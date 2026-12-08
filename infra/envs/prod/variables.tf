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

variable "billing_account" {
  description = "GCP billing account ID for the budget. Pass at runtime; do not commit."
  type        = string
  sensitive   = true
}

variable "budget_amount_eur" {
  description = "Monthly budget alert amount in EUR (T01: 5 EUR, alert at 90%)."
  type        = number
  default     = 5
}

variable "api_max_instances" {
  description = "Cloud Run max instances guardrail (T01: 3)."
  type        = number
  default     = 3
}
