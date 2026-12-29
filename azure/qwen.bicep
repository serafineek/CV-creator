// Serwer z modelem Qwen. Widzi go tylko strona, a gdy nikt nie sprawdza oferty, śpi i nic nie kosztuje.
param nazwa string
param obraz string
param strona string
param tozsamosc string
param rejestr string
param region string

resource www 'Microsoft.App/containerApps@2024-03-01' existing = { name: strona }
resource id 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' existing = { name: tozsamosc }

resource qwen 'Microsoft.App/containerApps@2024-03-01' = {
  name: nazwa
  location: region
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${id.id}': {} } }
  properties: {
    managedEnvironmentId: www.properties.managedEnvironmentId
    workloadProfileName: 'Consumption'
    configuration: {
      ingress: { external: false, targetPort: 3000 }
      registries: [ { server: '${rejestr}.azurecr.io', identity: id.id } ]
    }
    template: {
      containers: [
        { name: 'qwen', image: obraz, command: [ 'node', 'server/model.js' ], resources: { cpu: 4, memory: '8Gi' } }
      ]
      scale: { minReplicas: 0, maxReplicas: 1 }
    }
  }
}

output adres string = 'https://${qwen.properties.configuration.ingress.fqdn}'
