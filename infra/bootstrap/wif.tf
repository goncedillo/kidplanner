# T04/T11.3/T11.6: Workload Identity Federation for GitHub Actions (D-26, D-42).
# No service account JSON keys. The repository, environment and ref are checked by the
# provider, then narrowed again on every service-account binding.

resource "google_iam_workload_identity_pool" "github" {
  project                   = var.gcp_project_id
  workload_identity_pool_id = "github-actions"
  display_name              = "GitHub Actions"
  description               = "OIDC federation for kidplanner CI (D-26)."

  depends_on = [google_project_service.required]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  project                            = var.gcp_project_id
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub"

  attribute_mapping = {
    "google.subject"        = "assertion.sub"
    "attribute.repository"  = "assertion.repository"
    "attribute.environment" = "assertion.environment"
    "attribute.ref"         = "assertion.ref"
  }

  # D-42: production is main-only; trusted PR plans use a separate protected environment.
  attribute_condition = "assertion.repository == '${var.github_repository}' && ((assertion.environment == '${var.github_environment}' && assertion.ref == 'refs/heads/main') || (assertion.environment == 'infra-plan' && assertion.ref.startsWith('refs/pull/')))"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

locals {
  # The provider condition narrows these environment-scoped principals to the accepted ref.
  wif_production_principal = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.environment/${var.github_environment}"
  wif_plan_principal       = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.environment/infra-plan"
}

resource "google_service_account" "tf_plan" {
  project      = var.gcp_project_id
  account_id   = "kidplanner-tf-plan"
  display_name = "KidPlanner OpenTofu plan"
  description  = "Read-only infrastructure planning identity for trusted pull requests (D-26, D-42)."

  depends_on = [google_project_service.required]
}

resource "google_service_account" "tf_apply" {
  project      = var.gcp_project_id
  account_id   = "kidplanner-tf-apply"
  display_name = "KidPlanner OpenTofu apply"
  description  = "Manual-approval infrastructure apply identity for main (D-24, D-26)."

  depends_on = [google_project_service.required]
}

resource "google_service_account" "api_deploy" {
  project      = var.gcp_project_id
  account_id   = "kidplanner-api-deploy"
  display_name = "KidPlanner API deploy"
  description  = "Pushes API images and deploys the kidplanner-api service for main (D-25, D-26)."

  depends_on = [google_project_service.required]
}

resource "google_service_account_iam_member" "tf_plan_wif_user" {
  service_account_id = google_service_account.tf_plan.name
  role               = "roles/iam.workloadIdentityUser"
  # Workflow/PR trust is additionally guarded by the provider condition and protected infra-plan environment.
  member = local.wif_plan_principal
}

resource "google_service_account_iam_member" "tf_apply_wif_user" {
  service_account_id = google_service_account.tf_apply.name
  role               = "roles/iam.workloadIdentityUser"
  member             = local.wif_production_principal
}

resource "google_service_account_iam_member" "api_deploy_wif_user" {
  service_account_id = google_service_account.api_deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = local.wif_production_principal
}

# Plan reads project metadata and configured IAM state during refresh, but cannot mutate either.
resource "google_project_iam_member" "tf_plan_viewer" {
  project = var.gcp_project_id
  role    = "roles/viewer"
  member  = "serviceAccount:${google_service_account.tf_plan.email}"
}

# Plan only reads the versioned OpenTofu state; no write or delete capability is granted.
resource "google_storage_bucket_iam_member" "tf_plan_state_reader" {
  bucket = google_storage_bucket.tofu_state.name
  role   = "roles/storage.objectViewer"
  member = "serviceAccount:${google_service_account.tf_plan.email}"
}

# D-42: Secret Manager secretAdmin cannot be granted at project scope because GCP restricts
# it to secret resources. This project custom role manages the seven secret containers without
# granting secret value access (secretmanager.versions.access is intentionally excluded).
resource "google_project_iam_custom_role" "secret_container_admin" {
  project     = var.gcp_project_id
  role_id     = "kidplanner_secret_container_admin"
  title       = "KidPlanner Secret Container Admin"
  description = "Creates and manages prod secret containers and IAM without reading secret values (D-42)."
  permissions = [
    "secretmanager.secrets.create",
    "secretmanager.secrets.get",
    "secretmanager.secrets.list",
    "secretmanager.secrets.update",
    "secretmanager.secrets.delete",
    "secretmanager.secrets.getIamPolicy",
    "secretmanager.secrets.setIamPolicy",
  ]
}

data "google_project" "current" {
  project_id = var.gcp_project_id
}

# D-48: provider v8.10.0 GETs the SecretVersion after creation and during refresh.
# Keep read-back metadata access separate from container administration and scoped to one secret.
resource "google_project_iam_custom_role" "google_client_id_version_reader" {
  project     = var.gcp_project_id
  role_id     = "kidplanner_google_client_id_version_reader"
  title       = "KidPlanner Google Client ID Version Reader"
  description = "Reads version metadata for the Terraform-managed GOOGLE_CLIENT_ID secret (D-48)."
  permissions = [
    "secretmanager.versions.get",
  ]
}

# D-48: the project-level binding can exist before the prod root creates the secret.
# Its conditions use the project number and limit version creation and metadata read-back to GOOGLE_CLIENT_ID only.
resource "google_project_iam_member" "tf_apply_google_client_id_version_adder" {
  project = var.gcp_project_id
  role    = "roles/secretmanager.secretVersionAdder"
  member  = "serviceAccount:${google_service_account.tf_apply.email}"

  condition {
    title       = "google-client-id-secret-only"
    description = "Adds versions only to the GOOGLE_CLIENT_ID secret (D-48)."
    expression  = "resource.name == 'projects/${data.google_project.current.number}/secrets/GOOGLE_CLIENT_ID' || resource.name.startsWith('projects/${data.google_project.current.number}/secrets/GOOGLE_CLIENT_ID/')"
  }
}

resource "google_project_iam_member" "tf_apply_google_client_id_version_reader" {
  project = var.gcp_project_id
  role    = google_project_iam_custom_role.google_client_id_version_reader.name
  member  = "serviceAccount:${google_service_account.tf_apply.email}"

  condition {
    title       = "google-client-id-version-metadata-only"
    description = "Reads metadata only for GOOGLE_CLIENT_ID versions (D-48)."
    expression  = "resource.name == 'projects/${data.google_project.current.number}/secrets/GOOGLE_CLIENT_ID' || resource.name.startsWith('projects/${data.google_project.current.number}/secrets/GOOGLE_CLIENT_ID/')"
  }
}

# Apply manages only the runtime resource classes owned by infra/envs/prod.
# Project scope is retained only where this graph has no supported narrower resource binding.
resource "google_project_iam_member" "tf_apply_roles" {
  for_each = {
    # Required for repository creation and repository IAM. Owner must confirm a narrower role
    # combination if GCP role validation shows this project-wide grant is avoidable.
    "roles/artifactregistry.admin" = "roles/artifactregistry.admin"
    # Required for Cloud Run service creation and service IAM. run.developer alone cannot
    # replace the lifecycle/admin permissions used here; owner confirmation is required.
    "roles/run.admin" = "roles/run.admin"
    # Required at project scope to create and manage runtime secret containers before they exist.
    # The custom role excludes every secret-version and value-access permission.
    "kidplanner_secret_container_admin" = google_project_iam_custom_role.secret_container_admin.name
    # The prod root creates kidplanner-api; service-account creation is project-scoped and cannot
    # be granted on a service account that does not exist yet.
    "roles/iam.serviceAccountCreator" = "roles/iam.serviceAccountCreator"
    # Enables the APIs declared by infra/envs/prod.
    "roles/serviceusage.serviceUsageAdmin" = "roles/serviceusage.serviceUsageAdmin"
    # Reads project metadata needed by runtime configuration and billing budget planning.
    "roles/browser" = "roles/browser"
  }

  project = var.gcp_project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.tf_apply.email}"
}

# Apply manages the monthly project billing budget declared in infra/envs/prod.
resource "google_billing_account_iam_member" "tf_apply_budget_admin" {
  billing_account_id = var.billing_account
  role               = "roles/billing.costsManager"
  member             = "serviceAccount:${google_service_account.tf_apply.email}"
}

# Apply updates its bootstrap-owned state in GCS after owner approval.
resource "google_storage_bucket_iam_member" "tf_apply_state_writer" {
  bucket = google_storage_bucket.tofu_state.name
  role   = "roles/storage.objectUser"
  member = "serviceAccount:${google_service_account.tf_apply.email}"
}
