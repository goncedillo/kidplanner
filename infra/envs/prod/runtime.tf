# T07: GCP runtime (D-08, D-20, D-24, D-25, NFR-06, NFR-07).
# IaC owns the service, registry, secret containers, IAM and budget.
# CI owns the image (D-25): the image field is ignored after creation.

data "google_project" "prod" {
  project_id = var.gcp_project_id
}

data "google_service_account" "tf_apply" {
  project    = var.gcp_project_id
  account_id = "kidplanner-tf-apply"
}

data "google_service_account" "api_deploy" {
  project    = var.gcp_project_id
  account_id = "kidplanner-api-deploy"
}

resource "google_project_service" "runtime" {
  for_each = toset([
    "artifactregistry.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
  ])

  project            = var.gcp_project_id
  service            = each.value
  disable_on_destroy = false
}

resource "google_artifact_registry_repository" "images" {
  project       = var.gcp_project_id
  location      = var.gcp_region
  repository_id = "kidplanner"
  format        = "DOCKER"
  description   = "KidPlanner container images (D-08)."

  depends_on = [google_project_service.runtime]
}

resource "google_service_account" "api_runtime" {
  project      = var.gcp_project_id
  account_id   = "kidplanner-api"
  display_name = "KidPlanner API runtime"

  depends_on = [google_project_service.runtime]
}

# Apply may administer only the dedicated API runtime service account (D-26, NFR-07).
resource "google_service_account_iam_member" "tf_apply_api_runtime_admin" {
  service_account_id = google_service_account.api_runtime.name
  role               = "roles/iam.serviceAccountAdmin"
  member             = "serviceAccount:${data.google_service_account.tf_apply.email}"
}

# Required so apply can set the Cloud Run service identity (actAs); scoped to the runtime SA only, not project-wide.
resource "google_service_account_iam_member" "tf_apply_api_runtime_user" {
  service_account_id = google_service_account.api_runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${data.google_service_account.tf_apply.email}"
}

resource "google_cloud_run_v2_service" "api" {
  project             = var.gcp_project_id
  name                = "kidplanner-api"
  location            = var.gcp_region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = true

  scaling {
    min_instance_count = 0
    max_instance_count = var.api_max_instances
  }

  template {
    service_account = google_service_account.api_runtime.email
    # D-48: force a Cloud Run revision when the public OAuth client ID changes.
    annotations = {
      "kidplanner.app/google-client-id-sha256" = sha256(var.google_client_id)
    }

    scaling {
      min_instance_count = 0
      max_instance_count = var.api_max_instances
    }

    containers {
      # Placeholder until CI deploys the first image (D-25).
      image = "us-docker.pkg.dev/cloudrun/container/hello"

      env {
        name  = "BETTER_AUTH_URL"
        value = "https://kidplanner-api-rj6udkkfjq-no.a.run.app"
      }

      env {
        name  = "FRONTEND_ORIGIN"
        value = var.frontend_origin
      }

      env {
        name  = "TEM_ENDPOINT"
        value = var.tem_endpoint
      }

      dynamic "env" {
        for_each = var.enable_runtime_secrets ? local.runtime_secrets : toset([])
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.runtime[env.key].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].containers[0].image,
      client,
      client_version,
    ]
  }

  depends_on = [google_project_service.runtime]
}

# Secret containers only. Values other than GOOGLE_CLIENT_ID are added outside OpenTofu.
locals {
  runtime_secrets = toset([
    "DATABASE_URL",
    "DIRECT_DATABASE_URL",
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "TEM_SECRET_KEY",
    "TEM_SENDER_EMAIL",
  ])
}

resource "google_secret_manager_secret" "runtime" {
  for_each  = local.runtime_secrets
  project   = var.gcp_project_id
  secret_id = each.value

  replication {
    user_managed {
      replicas {
        location = "europe-southwest1"
      }
    }
  }

  depends_on = [google_project_service.runtime]
}

# D-48: the public Client ID is materialized from the GitHub Environment variable.
# This version is unconditional; enable_runtime_secrets only gates Cloud Run references.
resource "google_secret_manager_secret_version" "google_client_id" {
  secret      = google_secret_manager_secret.runtime["GOOGLE_CLIENT_ID"].id
  secret_data = var.google_client_id
}

resource "google_secret_manager_secret_iam_member" "api_reads" {
  for_each  = local.runtime_secrets
  project   = var.gcp_project_id
  secret_id = google_secret_manager_secret.runtime[each.key].secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.api_runtime.email}"
}

# T11.6: CI has separate, scoped permissions to release the API; it cannot administer IAM
# or infrastructure (D-25, D-26).
resource "google_artifact_registry_repository_iam_member" "api_deploy_push" {
  project    = var.gcp_project_id
  location   = var.gcp_region
  repository = google_artifact_registry_repository.images.name
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${data.google_service_account.api_deploy.email}"
}

resource "google_cloud_run_v2_service_iam_member" "api_deploy_service" {
  project  = var.gcp_project_id
  location = var.gcp_region
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.developer"
  member   = "serviceAccount:${data.google_service_account.api_deploy.email}"
}

resource "google_service_account_iam_member" "api_deploy_act_as_runtime" {
  service_account_id = google_service_account.api_runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${data.google_service_account.api_deploy.email}"
}

# D-08 / T01: budget alert 5 EUR per month, alert at 90% of spend.
resource "google_billing_budget" "prod" {
  billing_account = var.billing_account
  display_name    = "kidplanner-prod monthly"

  budget_filter {
    projects = ["projects/${data.google_project.prod.number}"]
  }

  amount {
    specified_amount {
      currency_code = "EUR"
      units         = tostring(var.budget_amount_eur)
    }
  }

  threshold_rules {
    threshold_percent = 0.9
  }
}

# Public invocation: the SPA calls the API from browsers outside GCP. Authentication and
# authorization live in the API (Better Auth, D-09, D-23). Scope: the API service only.
resource "google_cloud_run_v2_service_iam_member" "public_invoker" {
  project  = var.gcp_project_id
  location = var.gcp_region
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

output "api_url" {
  description = "Cloud Run service URL (D-23)."
  value       = google_cloud_run_v2_service.api.uri
}
