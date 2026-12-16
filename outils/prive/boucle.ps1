# Boucle du contenu privé (spec 027) : le mot de passe est tapé une fois, puis gardé en mémoire dans cet onglet.
# Il n'est jamais écrit sur le disque. Ctrl+C arrête la boucle ; fermer l'onglet oublie le mot de passe.
if (-not $env:MOTIFS_MOT_DE_PASSE) {
  $secret = Read-Host 'Mot de passe du contenu prive' -AsSecureString
  $env:MOTIFS_MOT_DE_PASSE = [System.Net.NetworkCredential]::new('', $secret).Password
}
node "$PSScriptRoot\boucle.ts" @args
# Code 2 : mot de passe refusé, on l'oublie pour que le prochain lancement le redemande.
if ($LASTEXITCODE -eq 2) { Remove-Item Env:MOTIFS_MOT_DE_PASSE -ErrorAction SilentlyContinue }
