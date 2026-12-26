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

variable "google_client_id" {
  description = "Public Google OAuth Client ID supplied from the GitHub Environment variable (D-48)."
  type        = string
  sensitive   = false

  validation {
    condition     = can(regex("^[0-9]+-[a-z0-9]+\\.apps\\.googleusercontent\\.com$", var.google_client_id))
    error_message = "google_client_id must match a Google OAuth web client ID."
  }
}

variable "cloudflare_account_id" {
  description = "Cloudflare account ID (non-secret identifier)."
  type        = string

  validation {
    condition     = length(trimspace(var.cloudflare_account_id)) > 0
    error_message = "cloudflare_account_id must not be empty."
  }
}

variable "cloudflare_zone_id" {
  description = "Cloudflare zone ID for kidplanner.app (non-secret identifier)."
  type        = string

  validation {
    condition     = length(trimspace(var.cloudflare_zone_id)) > 0
    error_message = "cloudflare_zone_id must not be empty."
  }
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

variable "frontend_origin" {
  description = "Production frontend origin for CORS and Better Auth (D-23, D-43). Local development uses http://localhost:4200 through the API .env file."
  type        = string
  default     = "https://my.kidplanner.app"
}

variable "tem_endpoint" {
  description = "Scaleway TEM endpoint (D-29)."
  type        = string
  default     = "https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails"
}

variable "enable_runtime_secrets" {
  description = "Defaults to true because all seven secret versions are ENABLED; setting false removes the Cloud Run secret references (T09)."
  type        = bool
  # Requires all referenced secret versions to exist (D-20, D-26).
  default = true
}
