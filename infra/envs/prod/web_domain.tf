# D-47: manage the production web custom domain with OpenTofu.
resource "cloudflare_workers_custom_domain" "web" {
  account_id  = var.cloudflare_account_id
  hostname    = "my.kidplanner.app"
  service     = "kidplanner-web"
  environment = "production"
  zone_id     = var.cloudflare_zone_id
}
