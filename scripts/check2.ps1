Start-Sleep -Seconds 60
try {
  $r = Invoke-WebRequest -Uri 'https://vibesmith-production.up.railway.app/api/health' -UseBasicParsing -TimeoutSec 30
  Write-Host ("status={0}" -f $r.StatusCode)
  Write-Host $r.Content
} catch {
  Write-Host ("err={0}" -f $_.Exception.Message)
}
