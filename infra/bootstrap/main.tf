# T03: GCP bootstrap (D-24, D-26, NFR-06, NFR-07).
# Applied manually by the owner. Do not run in CI.

locals {
  required_services = toset([
    "billingbudgets.googleapis.com",
    "cloudbilling.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "artifactregistry.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
    "storage.googleapis.com",
    "sts.googleapis.com",
  ])
}

resource "google_project_service" "required" {
  for_each = local.required_services

  project            = var.gcp_project_id
  service            = each.value
  disable_on_destroy = false
}

resource "google_storage_bucket" "tofu_state" {
  name     = var.state_bucket_name
  location = var.state_bucket_location
  project  = var.gcp_project_id

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  depends_on = [google_project_service.required]
}

resource "google_billing_project_info" "project" {
  project         = var.gcp_project_id
  billing_account = var.billing_account
}
