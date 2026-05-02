foreach ($u in @('https://vibesmith.up.railway.app/api/health', 'https://vibesmith-production.up.railway.app/api/health')) {
  try {
    $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 15
    Write-Host ("OK {0} -> {1} {2}" -f $u, $r.StatusCode, $r.Content)
  } catch {
    Write-Host ("ERR {0} -> {1}" -f $u, $_.Exception.Message)
  }
}
