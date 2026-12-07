# Prompts for Supabase keys in a Windows dialog and writes .env.local.
# Contains no secrets. Never prints the values it saves.
# Usage: npm run env:setup

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env.local'
$supabaseUrl = 'https://ljxpkullrecfucnxujtp.supabase.co'

# Keep existing keys unless new ones are entered.
$existingSecret = ''
$existingPublishable = ''
if (Test-Path $envFile) {
  $m = Select-String -Path $envFile -Pattern '^SUPABASE_SERVICE_ROLE_KEY=(.*)$'
  if ($m) { $existingSecret = $m.Matches[0].Groups[1].Value.Trim() }
  $m = Select-String -Path $envFile -Pattern '^NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)$'
  if ($m) { $existingPublishable = $m.Matches[0].Groups[1].Value.Trim() }
}

$form = New-Object Windows.Forms.Form
$form.Text = 'HireForIt - Supabase keys'
$form.Size = New-Object Drawing.Size(520, 300)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.TopMost = $true

function Add-Label($text, $y) {
  $l = New-Object Windows.Forms.Label
  $l.Text = $text
  $l.Location = New-Object Drawing.Point(16, $y)
  $l.Size = New-Object Drawing.Size(470, 20)
  $form.Controls.Add($l)
}
function Add-Box($y) {
  $b = New-Object Windows.Forms.TextBox
  $b.Location = New-Object Drawing.Point(16, $y)
  $b.Size = New-Object Drawing.Size(470, 24)
  $b.UseSystemPasswordChar = $true
  $form.Controls.Add($b)
  return $b
}

$pubHint = if ($existingPublishable) { 'leave blank to keep the saved one' } else { 'required, starts with sb_publishable_ or eyJ' }
Add-Label ("Publishable key ($pubHint):") 16
$pubBox = Add-Box 38
$secretHint = if ($existingSecret) { 'leave blank to keep the saved one' } else { 'starts with sb_secret_ or eyJ' }
Add-Label ("Secret / service_role key ($secretHint):") 76
$secBox = Add-Box 98

$show = New-Object Windows.Forms.CheckBox
$show.Text = 'Show what I typed'
$show.Location = New-Object Drawing.Point(16, 132)
$show.Size = New-Object Drawing.Size(200, 24)
$show.Add_CheckedChanged({
  $pubBox.UseSystemPasswordChar = -not $show.Checked
  $secBox.UseSystemPasswordChar = -not $show.Checked
})
$form.Controls.Add($show)

$err = New-Object Windows.Forms.Label
$err.ForeColor = [Drawing.Color]::Firebrick
$err.Location = New-Object Drawing.Point(16, 162)
$err.Size = New-Object Drawing.Size(470, 36)
$form.Controls.Add($err)

$ok = New-Object Windows.Forms.Button
$ok.Text = 'Save'
$ok.Location = New-Object Drawing.Point(300, 208)
$ok.Size = New-Object Drawing.Size(88, 30)
$cancel = New-Object Windows.Forms.Button
$cancel.Text = 'Cancel'
$cancel.Location = New-Object Drawing.Point(398, 208)
$cancel.Size = New-Object Drawing.Size(88, 30)
$cancel.DialogResult = [Windows.Forms.DialogResult]::Cancel
$form.CancelButton = $cancel
$form.AcceptButton = $ok
$form.Controls.Add($ok)
$form.Controls.Add($cancel)

$ok.Add_Click({
  $p = $pubBox.Text.Trim()
  if (-not $p) { $p = $existingPublishable }
  $s = $secBox.Text.Trim()
  if (-not ($p.StartsWith('sb_publishable_') -or $p.StartsWith('eyJ'))) {
    $err.Text = 'The publishable key should start with sb_publishable_ or eyJ.'
    return
  }
  if ($s -and -not ($s.StartsWith('sb_secret_') -or $s.StartsWith('eyJ'))) {
    $err.Text = 'The secret key should start with sb_secret_ or eyJ (or leave it blank).'
    return
  }
  if ($s -and $s -eq $p) {
    $err.Text = 'The two keys are the same. Check you pasted the right ones.'
    return
  }
  $form.DialogResult = [Windows.Forms.DialogResult]::OK
  $form.Close()
})

$result = $form.ShowDialog()
if ($result -ne [Windows.Forms.DialogResult]::OK) {
  Write-Host 'cancelled - nothing saved'
  exit 1
}

$publishable = $pubBox.Text.Trim()
if (-not $publishable) { $publishable = $existingPublishable }
$secret = $secBox.Text.Trim()
if (-not $secret) { $secret = $existingSecret }

$content = @"
# Written by scripts/set-env.ps1. Never commit .env.local.
# Where to find each value: docs/DEPLOYMENT.md

# Public (safe in the browser)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=$supabaseUrl
NEXT_PUBLIC_SUPABASE_ANON_KEY=$publishable

# Server only (never prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=$secret
"@
[IO.File]::WriteAllText($envFile, $content + "`n", (New-Object Text.UTF8Encoding $false))
$publishable = $null; $secret = $null; $form.Dispose()

# Only the current Windows user can read the file.
$user = "$env:USERDOMAIN\$env:USERNAME"
icacls $envFile /inheritance:r /grant:r "${user}:(F)" | Out-Null

Write-Host 'saved'
