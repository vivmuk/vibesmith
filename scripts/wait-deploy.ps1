$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$depId = 'feea806f-66ae-4bf6-bb41-46f7042c9f31'
$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

$q = @'
query d($id: String!) {
  deployment(id: $id) {
    id status meta canRedeploy
  }
}
'@

for ($i=1; $i -le 40; $i++) {
  $body = @{ query = $q; variables = @{ id = $depId } } | ConvertTo-Json -Depth 5
  try {
    $r = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body
    $st = $r.data.deployment.status
    Write-Host ("[{0:HH:mm:ss}] attempt {1} status={2}" -f (Get-Date), $i, $st)
    if ($st -in @('SUCCESS','FAILED','CRASHED','REMOVED','SKIPPED')) { break }
  } catch {
    Write-Host ("err: {0}" -f $_.Exception.Message)
  }
  Start-Sleep -Seconds 15
}

# Final test against the API
Write-Host ""
Write-Host "=== Test prod music endpoint ==="
$body = @{ type = 'music'; prompt = 'Ambient electronic, 80 BPM, warm analog synth pads, soft piano notes, dreamy progression' } | ConvertTo-Json
try {
  $r = Invoke-RestMethod -Uri 'https://vibesmith.up.railway.app/api/generate' -Method Post -Headers @{ 'Content-Type' = 'application/json' } -Body $body
  $r | ConvertTo-Json -Depth 10
} catch {
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
