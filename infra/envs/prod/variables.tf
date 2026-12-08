variable "gcp_project_id" {
  description = "GCP project ID. Supply this value at runtime; no project ID is stored in the scaffold."
  type        = string
}

variable "gcp_region" {
  description = "GCP region. Supply this value at runtime; no region is stored in the scaffold."
  type        = string
}

variable "neon_api_key" {
  description = "Neon API key supplied through an approved secret mechanism."
  type        = string
  sensitive   = true
}

variable "neon_org_id" {
  description = "Neon organization ID that owns the project (non-secret identifier)."
  type        = string
}
