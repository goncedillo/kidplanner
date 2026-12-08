output "state_bucket_name" {
  description = "GCS bucket that stores OpenTofu remote state."
  value       = google_storage_bucket.tofu_state.name
}

output "state_bucket_location" {
  description = "Location of the remote state bucket."
  value       = google_storage_bucket.tofu_state.location
}

output "enabled_services" {
  description = "GCP APIs enabled for the project."
  value       = sort([for service in google_project_service.required : service.service])
}

output "wif_provider" {
  description = "Value for the GitHub Environment secret GCP_WORKLOAD_IDENTITY_PROVIDER (D-26)."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "ci_service_account" {
  description = "Value for the GitHub Environment secret GCP_SERVICE_ACCOUNT (D-26)."
  value       = google_service_account.ci.email
}
