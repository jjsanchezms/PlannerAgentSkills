<#
.SYNOPSIS
    Creates an Entra ID (Azure AD) app registration for PlannerAgentSkills.

.DESCRIPTION
    This script:
    1. Creates an app registration with required Microsoft Graph permissions
    2. Creates a client secret
    3. Grants admin consent for the permissions
    4. Outputs the .env values needed by the CLI tool

.PREREQUISITES
    - Azure CLI (az) installed and logged in
    - Sufficient permissions to create app registrations and grant admin consent

.USAGE
    .\setup-entra-app.ps1 [-AppName "PlannerAgentSkills"] [-SecretDays 365]
#>

param(
    [string]$AppName = "PlannerAgentSkills",
    [int]$SecretDays = 365
)

$ErrorActionPreference = "Stop"

Write-Host "`n=== PlannerAgentSkills — Entra ID App Registration Setup ===" -ForegroundColor Cyan
Write-Host ""

# ── Check Azure CLI login ─────────────────────────────────────────────────

Write-Host "Checking Azure CLI login..." -ForegroundColor Yellow
try {
    $account = az account show 2>$null | ConvertFrom-Json
    Write-Host "  Logged in as: $($account.user.name)" -ForegroundColor Green
    Write-Host "  Tenant ID:    $($account.tenantId)" -ForegroundColor Green
    $TenantId = $account.tenantId
}
catch {
    Write-Host "  Not logged in. Running 'az login'..." -ForegroundColor Yellow
    az login
    $account = az account show | ConvertFrom-Json
    $TenantId = $account.tenantId
}

Write-Host ""

# ── Check if app already exists ───────────────────────────────────────────

Write-Host "Checking if app '$AppName' already exists..." -ForegroundColor Yellow
$existing = az ad app list --display-name $AppName 2>$null | ConvertFrom-Json
if ($existing -and $existing.Count -gt 0) {
    Write-Host "  App '$AppName' already exists (appId: $($existing[0].appId))" -ForegroundColor Yellow
    $response = Read-Host "  Do you want to use the existing app? (y/n)"
    if ($response -eq "y" -or $response -eq "Y") {
        $AppId = $existing[0].appId
        $ObjectId = $existing[0].id
        Write-Host "  Using existing app: $AppId" -ForegroundColor Green
    }
    else {
        Write-Host "  Exiting. Rename your app or delete the existing one." -ForegroundColor Red
        exit 1
    }
}
else {
    # ── Create app registration ─────────────────────────────────────────────

    Write-Host "Creating app registration '$AppName'..." -ForegroundColor Yellow

    # Microsoft Graph API ID
    $GraphApiId = "00000003-0000-0000-c000-000000000000"

    # Required permission IDs (Application permissions):
    # Group.Read.All:      5b567255-7703-4780-807c-7be8301ae99b
    # Tasks.ReadWrite.All:  44e666d1-d276-445b-a5fc-8815eeb81d55
    # User.Read.All:        df021288-bdef-4463-88db-98f22de89214

    $requiredAccess = @"
[{
    "resourceAppId": "$GraphApiId",
    "resourceAccess": [
        { "id": "5b567255-7703-4780-807c-7be8301ae99b", "type": "Role" },
        { "id": "44e666d1-d276-445b-a5fc-8815eeb81d55", "type": "Role" },
        { "id": "df021288-bdef-4463-88db-98f22de89214", "type": "Role" }
    ]
}]
"@

    $tempFile = [System.IO.Path]::GetTempFileName()
    $requiredAccess | Out-File -FilePath $tempFile -Encoding utf8

    $app = az ad app create `
        --display-name $AppName `
        --required-resource-accesses "@$tempFile" `
        --sign-in-audience "AzureADMyOrg" | ConvertFrom-Json

    Remove-Item $tempFile -Force

    $AppId = $app.appId
    $ObjectId = $app.id

    Write-Host "  Created app: $AppId" -ForegroundColor Green
}

Write-Host ""

# ── Create client secret ────────────────────────────────────────────────

Write-Host "Creating client secret (valid for $SecretDays days)..." -ForegroundColor Yellow
$endDate = (Get-Date).AddDays($SecretDays).ToString("yyyy-MM-ddTHH:mm:ssZ")
$secret = az ad app credential reset `
    --id $ObjectId `
    --display-name "PlannerAgentSkills-Secret" `
    --end-date $endDate `
    --query password `
    --output tsv

Write-Host "  Client secret created" -ForegroundColor Green
Write-Host ""

# ── Create service principal ────────────────────────────────────────────

Write-Host "Ensuring service principal exists..." -ForegroundColor Yellow
$sp = az ad sp show --id $AppId 2>$null | ConvertFrom-Json
if (-not $sp) {
    $sp = az ad sp create --id $AppId | ConvertFrom-Json
    Write-Host "  Service principal created" -ForegroundColor Green
}
else {
    Write-Host "  Service principal already exists" -ForegroundColor Green
}

Write-Host ""

# ── Grant admin consent ─────────────────────────────────────────────────

Write-Host "Granting admin consent for Graph API permissions..." -ForegroundColor Yellow
Write-Host "  (This may take a few seconds)" -ForegroundColor Gray
Start-Sleep -Seconds 5
try {
    az ad app permission admin-consent --id $AppId
    Write-Host "  Admin consent granted" -ForegroundColor Green
}
catch {
    Write-Host "  WARNING: Could not auto-grant admin consent." -ForegroundColor Yellow
    Write-Host "  You may need to grant consent manually in the Azure portal:" -ForegroundColor Yellow
    Write-Host "  https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/~/CallAnAPI/appId/$AppId" -ForegroundColor Cyan
}

Write-Host ""

# ── Output .env values ──────────────────────────────────────────────────

Write-Host "=== Configuration Values ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Add these to your cli/.env file:" -ForegroundColor Yellow
Write-Host ""
Write-Host "CLIENT_ID=$AppId" -ForegroundColor White
Write-Host "TENANT_ID=$TenantId" -ForegroundColor White
Write-Host "CLIENT_SECRET=$secret" -ForegroundColor White
Write-Host ""

# Write to .env file if it doesn't exist
$envPath = Join-Path $PSScriptRoot "..\cli\.env"
if (-not (Test-Path $envPath)) {
    @"
CLIENT_ID=$AppId
TENANT_ID=$TenantId
CLIENT_SECRET=$secret
GROUP_ID=
PLAN_ID=
"@ | Out-File -FilePath $envPath -Encoding utf8 -NoNewline

    Write-Host "  .env file written to: $envPath" -ForegroundColor Green
}
else {
    Write-Host "  .env file already exists — not overwriting" -ForegroundColor Yellow
    Write-Host "  Update it manually with the values above" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Setup Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. cd cli && npm install" -ForegroundColor White
Write-Host "  2. Optionally add GROUP_ID and PLAN_ID to .env" -ForegroundColor White
Write-Host "  3. npm run dev -- tasks list --plan-id <your-plan-id>" -ForegroundColor White
Write-Host ""
