# HCC AI KennisKompas

Joomla-component voor een AI-chat met Ollama en toegang tot HCC-groeperingen en openbare RSS-agenda’s.

## Installatie

Maak een installatiepakket en installeer het via de Joomla-extensiebeheerder.

```bash
zip -r com_aiassistant-1.4.19.zip com_aiassistant.xml admin site media
```

Stel in de componentopties de Ollama-verbinding en eventuele webzoekinstellingen in. Voor de HCC-groeperingen gebruikt de component de tabel `#__HCCGroeperingen` met de velden `code`, `naam` en `url`.

## Broncode

- `admin/` bevat de beheercomponent en SQL-bestanden.
- `site/` bevat de frontendcomponent.
- `media/` bevat de CSS en JavaScript.
- `com_aiassistant.xml` is het Joomla-manifest.
