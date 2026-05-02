$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$serviceId = '1bf1fa57-c7da-4e2a-8b11-dcbc1ebdc3ee'
$envId = '7ef84b5b-45a4-4e8d-bb2d-117ba34245eb'
$repo = 'vivgatesAI/vibesmith'
$branch = 'main'
$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

# Update service with repo source
$mut = @'
mutation upd($serviceId: String!, $environmentId: String!, $source: ServiceSourceInput!) {
  serviceInstanceUpdate(
    serviceId: $serviceId
    environmentId: $environmentId
    input: { source: $source }
  )
}
'@
$body = @{
  query = $mut
  variables = @{
    serviceId = $serviceId
    environmentId = $envId
    source = @{ repo = $repo }
  }
} | ConvertTo-Json -Depth 6

try {
  $r = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body
  $r | ConvertTo-Json -Depth 10
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}

# Now trigger a deploy of the latest commit on main
Write-Host ""
Write-Host "=== Trigger deployment from main ==="
$dep = @'
mutation trigger($projectId: String!, $serviceId: String!, $environmentId: String!, $commitSha: String) {
  serviceInstanceDeployV2(
    serviceId: $serviceId
    environmentId: $environmentId
    commitSha: $commitSha
  )
}
'@
$body2 = @{
  query = $dep
  variables = @{
    projectId = '07f1cc76-0f88-4bcc-95c7-1ccf0daf5c08'
    serviceId = $serviceId
    environmentId = $envId
    commitSha = $null
  }
} | ConvertTo-Json -Depth 5

try {
  $r2 = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body2
  $r2 | ConvertTo-Json -Depth 10
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
