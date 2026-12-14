# T05: Neon Postgres 17 in Frankfurt (D-07, D-18, D-28, NFR-06).
# Connection URIs carry passwords: they are not exposed as outputs here (see T09, D-24).

resource "neon_project" "prod" {
  name       = "kidplanner-prod"
  org_id     = var.neon_org_id
  region_id  = "aws-eu-central-1"
  pg_version = 17
  # D-07: Neon Free allows 6 hours of restore history (21600 s).
  history_retention_seconds = 21600
}

resource "neon_database" "app" {
  project_id = neon_project.prod.id
  branch_id  = neon_project.prod.default_branch_id
  name       = "kidplanner"
  owner_name = neon_project.prod.database_user
}
