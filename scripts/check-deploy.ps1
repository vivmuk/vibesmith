Start-Sleep -Seconds 90
try {
  $r = Invoke-WebRequest -Uri 'https://vibesmith-production.up.railway.app/api/health' -UseBasicParsing
  Write-Host ("health: {0} {1}" -f $r.StatusCode, $r.Content)
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
}
