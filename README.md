# AI Assistant

AI Assistant is een Joomla-component voor een AI-chat met Ollama. Organisatiespecifieke bronnen worden via plugins toegevoegd.

## Installatie

Maak een installatiepakket en installeer het via de Joomla-extensiebeheerder.

```bash
zip -r com_aiassistant-1.4.19.zip com_aiassistant.xml admin site media
```

Stel in de componentopties de Ollama-verbinding en eventuele webzoekinstellingen in. Installeer en activeer voor HCC-bronnen de afzonderlijke plugin AI Assistant - HCC.

## Broncode

- `admin/` bevat de beheercomponent en SQL-bestanden.
- `site/` bevat de frontendcomponent.
- `media/` bevat de CSS en JavaScript.
- `com_aiassistant.xml` is het Joomla-manifest.
