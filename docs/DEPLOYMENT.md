# Deploy InclusiveJobs to Render with Neon

Stage 11 uses a single Render web service on the Free plan, a separate Neon database and manual deploys. The production website and API share one HTTPS origin. The public repository and application URLs will be recorded after verification.

## 1. GitHub

In GitHub, check **Your repositories** for an existing `inclusive-jobs` repository. If none exists, open [New repository](https://github.com/new), select your owner account, enter `inclusive-jobs`, and use this description:

> Accessibility-first employment marketplace featuring multilingual assistance, explainable job recommendations and end-to-end recruitment workflows.

Choose **Private** during setup. Leave README, license and .gitignore initialization unselected. Click **Create repository** and copy the HTTPS repository URL. Review the commit author email metadata before public publication. [GitHub instructions for an existing repository](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

After the owner approves publication, verify that the URL is the approved repository and check its existing history. If there is no local `origin` and the confirmed repository is empty, the commands are:

```powershell
git remote -v
git ls-remote REPLACE_WITH_CONFIRMED_HTTPS_REPOSITORY_URL
git remote add origin REPLACE_WITH_CONFIRMED_HTTPS_REPOSITORY_URL
git push -u origin main
```

The first command lists existing destinations. The second checks the approved server for branches and tags. The third saves the approved URL locally. The last uploads `main` and sets its default upstream. If the remote has history, inspect it first. The owner can then change visibility under **Settings → General → Danger Zone → Change repository visibility** after explicitly approving public access.

## 2. Separate Neon destination

After approving a production destination, open the Neon Console, choose the organization, then **New Project**. Choose a free project if quota permits and a region near Render. Name it `inclusive-jobs-production`. Use a fresh database, preferably named `inclusive_jobs_prod`. If a separate project is unavailable, use a fresh empty database on an independently approved Neon branch and a role restricted to that database. Do not use a data-bearing copy of development. Record the approved endpoint hostname and database name separately. Use the dashboard's **Connect** dialog for the corresponding connection URL. [Neon projects](https://neon.com/docs/manage/projects) · [Connect to Neon](https://neon.com/docs/connect/connect-from-any-app)

From the repository root, open a fresh PowerShell session. Enter the URL with masked input. Substitute actual non-secret hostname and database name values you independently checked in the Neon console.

```powershell
$env:NODE_ENV = 'production'
$env:INCLUSIVE_JOBS_PROD_HOST = 'REPLACE_WITH_APPROVED_NEON_HOSTNAME'
$env:INCLUSIVE_JOBS_PROD_DATABASE = 'REPLACE_WITH_APPROVED_DATABASE_NAME'
$env:DATABASE_URL = [Net.NetworkCredential]::new('', (Read-Host 'Production Neon URL' -AsSecureString)).Password
npm.cmd run db:status
npm.cmd run db:migrate
npm.cmd run db:migrate
npm.cmd run db:status
```

The first status check confirms the connection and destination before writes. Review it and proceed with approval. The first migration call installs pending tracked migrations, including the résumé tables in 008 and WhatsApp preference and outbox tables in 009. The second checks repeatability, and the last reports the recorded versions. A hostname, database name or migration checksum mismatch must stop maintenance. This procedure uses the local terminal because Render Free does not include a service shell. [Render Free limits](https://render.com/docs/free)

### Optional fictional catalogue

Run only with separate approval, after migrations and **before** provisioning an administrator or opening public registration. The production guard refuses a database that already contains user accounts. The existing seed creates clearly labelled fictional listings across 14 categories and synthetic accounts. It does not use a development-data export or create a privileged shared account.

```powershell
$env:INCLUSIVE_JOBS_SEED_DEMO = 'true'
$env:INCLUSIVE_JOBS_SEED_PRODUCTION_DEMO = 'true'
$env:DEMO_ACCOUNT_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Private random demo password' -AsSecureString)).Password
npm.cmd run db:seed
Remove-Item Env:INCLUSIVE_JOBS_SEED_DEMO, Env:INCLUSIVE_JOBS_SEED_PRODUCTION_DEMO, Env:DEMO_ACCOUNT_PASSWORD
```

Choose a random password of 12–72 UTF-8 bytes and keep it private. The fictional listings demonstrate discovery. Use approved temporary accounts for recruitment testing.

### Administrator

After explicit approval, use the same confirmed maintenance session. Set `INCLUSIVE_JOBS_CREATE_ADMIN=true`, `ADMIN_DISPLAY_NAME`, and `ADMIN_EMAIL`. Set `ADMIN_PASSWORD` with masked input using the same PowerShell method shown above. Run `npm.cmd run admin:create`. The command does not convert an existing email into an administrator. Close the maintenance terminal after completing the approved operations.

## 3. Render

In Render, sign in, authorize GitHub access only for the approved repository, and select **New → Blueprint** to use `render.yaml`, or **New → Web Service** for manual setup. For manual setup, select the repository and `main`, leave **Root Directory** blank, select Node and **Free**, and turn off automatic deploys. Enter:

| Render field | Value |
| --- | --- |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Node version | `>=24 <25` |

Add production values directly in **Environment**. Obtain the actual assigned HTTPS service origin from the Render dashboard and use it for `AUTH_TRUSTED_ORIGINS`. Keep `WHATSAPP_ENABLED=false` and leave all Cloud and proactive WhatsApp secrets unset until Stage 11.1. The résumé builder, public WhatsApp preview and in-app alerts work without those credentials. Use the full [environment variable list](ENVIRONMENT_VARIABLES.md).

Start a manual deployment after checking the target and environment. In **Events/Logs**, review build and startup results. Verify the assigned Render URL before recording it. Render Free services can sleep after 15 idle minutes and take about a minute to wake. [Render first deploy](https://render.com/docs/your-first-deploy) · [Render Free limits](https://render.com/docs/free)

## 4. Verify before announcing the link

Check the homepage, job listing and detail pages, direct route refresh, JSON health at `/api/health` and `/api/health/db`, and JSON 404 for unknown API routes. Confirm production sign-in, session persistence, logout, HTTPS cookies, trusted-origin enforcement and protected routes. Check all three interface languages, keyboard navigation, the assistant, mobile layout, résumé printing and disabled WhatsApp settings. Use approved temporary accounts for the cross-account recruitment exercise. Only remove test records if their deletion and exact ownership have been approved.
