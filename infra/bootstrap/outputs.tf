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
  # Marked sensitive because it identifies the trust boundary used for WIF token exchange.
  description = "Value for the GCP_WORKLOAD_IDENTITY_PROVIDER GitHub Environment variable (D-26)."
  value       = google_iam_workload_identity_pool_provider.github.name
  sensitive   = true
}

output "tf_plan_service_account" {
  description = "Service account email for protected same-repository pull request plans (D-26, D-42)."
  value       = google_service_account.tf_plan.email
  sensitive   = true
}

output "tf_apply_service_account" {
  description = "Service account email for approval-gated production applies (D-26)."
  value       = google_service_account.tf_apply.email
  sensitive   = true
}

output "api_deploy_service_account" {
  description = "Service account email for the GCP_SERVICE_ACCOUNT production environment variable (D-26)."
  value       = google_service_account.api_deploy.email
  sensitive   = true
}
