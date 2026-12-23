<?php
defined('_JEXEC') or die;

use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\HTML\HTMLHelper;
use Hcc\Component\Aiassistant\Site\Service\AssistantInstructions;

$params = ComponentHelper::getParams('com_aiassistant');
$name = (string) $params->get('assistant_name', 'AI Assistant');
$instructions = (string) $params->get('assistant_instructions', '');
if (trim($instructions) === '') {
	$instructions = AssistantInstructions::defaults();
}
?>
<form action="index.php?option=com_aiassistant" method="post" id="adminForm">
	<div class="container-fluid">
		<h2>Assistentinstellingen</h2>
		<div class="mb-3">
			<label class="form-label" for="assistant_name">Naam van de assistent</label>
			<input class="form-control" id="assistant_name" name="assistant_name" maxlength="150" value="<?php echo htmlspecialchars($name, ENT_QUOTES, 'UTF-8'); ?>">
		</div>
		<div class="mb-3">
			<label class="form-label" for="assistant_instructions">Systeeminstructies voor de AI</label>
			<p class="form-text">Pas de instructies aan. Gebruik {assistant_name} voor de naam en %s voor de gekozen antwoordtaal.</p>
			<textarea class="form-control" id="assistant_instructions" name="assistant_instructions" rows="24"><?php echo htmlspecialchars($instructions, ENT_QUOTES, 'UTF-8'); ?></textarea>
		</div>
		<button class="btn btn-primary" type="submit" onclick="document.getElementById('task').value='display.save'">Instellingen opslaan</button>
		<button class="btn btn-secondary" type="button" id="restoreInstructions">Standaardinstructies herstellen</button>
		<textarea hidden id="defaultInstructions"><?php echo htmlspecialchars(AssistantInstructions::defaults(), ENT_QUOTES, 'UTF-8'); ?></textarea>
		<input type="hidden" name="task" id="task" value="display.save">
		<?php echo HTMLHelper::_('form.token'); ?>
	</div>
</form>
<script>
document.getElementById('restoreInstructions').addEventListener('click', function () {
	if (window.confirm('Standaardinstructies terugzetten? Sla daarna op om de wijziging te bewaren.')) {
		document.getElementById('assistant_instructions').value = document.getElementById('defaultInstructions').value;
	}
});
</script>
