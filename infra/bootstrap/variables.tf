variable "gcp_project_id" {
  description = "GCP project ID."
  type        = string
  default     = "kidplanner-prod"
}

variable "gcp_region" {
  description = "GCP region for bootstrap resources."
  type        = string
  default     = "europe-southwest1"
}

variable "billing_account" {
  description = "GCP billing account ID. Pass at apply time; do not commit."
  type        = string
  sensitive   = true
}

variable "state_bucket_name" {
  description = "Globally unique GCS bucket name for OpenTofu remote state."
  type        = string
  default     = "kidplanner-infra-states"
}

variable "state_bucket_location" {
  description = "EU location for the state bucket (NFR-06)."
  type        = string
  default     = "europe-southwest1"
}

variable "github_repository" {
  description = "GitHub repository in owner/name form for WIF (D-26)."
  type        = string
  default     = "goncedillo/kidplanner"
}

variable "github_environment" {
  description = "GitHub Actions environment allowed to use production credentials."
  type        = string
  default     = "production"
}
