# Server setup — daivelle.com

Host: Lectus server (Ubuntu 22.04, nginx 1.18), behind Cloudflare.

| What | Where |
| --- | --- |
| Site files (synced from `dist/`) | `/home/projects/daivelle` (owner `daivelle-deploy`) |
| nginx site | `/etc/nginx/sites-available/daivelle.com` ← `deploy/nginx/daivelle.com.conf` |
| nginx snippets | `/etc/nginx/snippets/daivelle-site.conf`, `daivelle-security.conf` |
| TLS certificate | `/etc/letsencrypt/live/daivelle.com` (webroot `/var/www/certbot`, renew hook reloads nginx) |
| Logs | `/var/log/nginx/daivelle.{access,error}.log` |

## Deploy user

GitHub Actions connects as `daivelle-deploy`, a system user with no password. Its only key in
`~/.ssh/authorized_keys` is restricted to:

```
command="/usr/bin/rrsync /home/projects/daivelle",restrict ssh-ed25519 … daivelle-deploy@github-actions
```

so the key can only rsync into the site folder: no shell, no forwarding, no other paths.

## Updating nginx config

```bash
scp deploy/nginx/daivelle.com.conf root@SERVER:/etc/nginx/sites-available/daivelle.com
scp deploy/nginx/daivelle-site.conf root@SERVER:/etc/nginx/snippets/daivelle-site.conf
scp deploy/nginx/daivelle-security.conf root@SERVER:/etc/nginx/snippets/daivelle-security.conf
ssh root@SERVER 'nginx -t && systemctl reload nginx'
```

If you change the inline `<script>` in `build.mjs`, update the `sha256-…` hash in
`daivelle-security.conf` (CSP):
`printf "%s" "<script body>" | openssl dgst -sha256 -binary | base64`.

## Rotating the deploy key

```bash
ssh-keygen -t ed25519 -N "" -C daivelle-deploy@github-actions -f deploy_key
# replace the key in /home/daivelle-deploy/.ssh/authorized_keys (keep the command="…",restrict prefix)
gh secret set DEPLOY_SSH_KEY < deploy_key && rm deploy_key deploy_key.pub
```

## Cloudflare

SSL/TLS mode **Full (strict)** is recommended now that the origin has a valid certificate.
