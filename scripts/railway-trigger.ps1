$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$serviceId = '1bf1fa57-c7da-4e2a-8b11-dcbc1ebdc3ee'
$envId = '7ef84b5b-45a4-4e8d-bb2d-117ba34245eb'
$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

# Try serviceInstanceDeployV2
$mut = @'
mutation trigger($serviceId: String!, $environmentId: String!) {
  serviceInstanceDeployV2(serviceId: $serviceId, environmentId: $environmentId)
}
'@
$body = @{
  query = $mut
  variables = @{ serviceId = $serviceId; environmentId = $envId }
} | ConvertTo-Json -Depth 5

try {
  $r = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body
  $r | ConvertTo-Json -Depth 10
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
