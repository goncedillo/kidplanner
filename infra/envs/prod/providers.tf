provider "google" {
  project = var.gcp_project_id
  region  = var.gcp_region

  # Bill API calls (budgets, billing) to the project, not the local ADC default.
  user_project_override = true
  billing_project       = var.gcp_project_id
}

provider "neon" {
  api_key = var.neon_api_key
}

provider "cloudflare" {}
