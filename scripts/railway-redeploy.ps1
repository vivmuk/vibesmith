$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$projectId = '07f1cc76-0f88-4bcc-95c7-1ccf0daf5c08'
$serviceId = '1bf1fa57-c7da-4e2a-8b11-dcbc1ebdc3ee'
$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

# First, find the environment id
$envQ = @'
query getProject($id: String!) {
  project(id: $id) {
    environments {
      edges { node { id name } }
    }
  }
}
'@
$body = @{ query = $envQ; variables = @{ id = $projectId } } | ConvertTo-Json -Depth 5
$envRes = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body
$envRes | ConvertTo-Json -Depth 10
$envId = $envRes.data.project.environments.edges[0].node.id
Write-Host ("envId={0}" -f $envId)

# Trigger redeploy via serviceInstanceRedeploy
$redeployQ = @'
mutation redeploy($serviceId: String!, $environmentId: String!) {
  serviceInstanceRedeploy(serviceId: $serviceId, environmentId: $environmentId)
}
'@
$rb = @{ query = $redeployQ; variables = @{ serviceId = $serviceId; environmentId = $envId } } | ConvertTo-Json -Depth 5
try {
  $rr = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $rb
  $rr | ConvertTo-Json -Depth 10
} catch {
  Write-Host ("ERR: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
