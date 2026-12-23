<?php
defined('_JEXEC') or die;

use Joomla\CMS\HTML\HTMLHelper;
use Joomla\CMS\Language\Text;

HTMLHelper::_('stylesheet', 'media/com_aiassistant/css/chat.css', ['version' => 'auto']);
HTMLHelper::_('script', 'media/com_aiassistant/js/chat.js', ['version' => 'auto'], ['defer' => true]);
?>
<section class="aia" id="aia-chat" data-endpoint="<?php echo htmlspecialchars($this->endpoint, ENT_QUOTES, 'UTF-8'); ?>" data-projects-endpoint="<?php echo htmlspecialchars($this->projectsEndpoint, ENT_QUOTES, 'UTF-8'); ?>" data-project-load-endpoint="<?php echo htmlspecialchars($this->projectLoadEndpoint, ENT_QUOTES, 'UTF-8'); ?>" data-project-create-endpoint="<?php echo htmlspecialchars($this->projectCreateEndpoint, ENT_QUOTES, 'UTF-8'); ?>" data-project-delete-endpoint="<?php echo htmlspecialchars($this->projectDeleteEndpoint, ENT_QUOTES, 'UTF-8'); ?>" data-project-new-chat="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_PROJECT_NEW_CHAT'), ENT_QUOTES, 'UTF-8'); ?>" data-project-name-prompt="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_PROJECT_NAME_PROMPT'), ENT_QUOTES, 'UTF-8'); ?>" data-project-delete-confirm="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_PROJECT_DELETE_CONFIRM'), ENT_QUOTES, 'UTF-8'); ?>" data-token="<?php echo htmlspecialchars($this->formToken, ENT_QUOTES, 'UTF-8'); ?>" data-download-reply="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_DOWNLOAD_REPLY'), ENT_QUOTES, 'UTF-8'); ?>" data-download-file="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_DOWNLOAD_FILE'), ENT_QUOTES, 'UTF-8'); ?>" data-file-error="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_FILE_ERROR'), ENT_QUOTES, 'UTF-8'); ?>" data-greeting="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_GREETING'), ENT_QUOTES, 'UTF-8'); ?>" data-drop-hint="<?php echo htmlspecialchars(Text::_('COM_AIASSISTANT_DROP_HERE'), ENT_QUOTES, 'UTF-8'); ?>" data-user-id="<?php echo (int) $this->userId; ?>" data-max-files="<?php echo (int) $this->uploadLimits['maxFiles']; ?>" data-max-file-size-kb="<?php echo (int) $this->uploadLimits['maxFileSizeKb']; ?>" data-max-total-size-kb="<?php echo (int) $this->uploadLimits['maxTotalSizeKb']; ?>">
	<header class="aia__header">
		<div>
			<div class="aia__title">
				<h1><?php echo htmlspecialchars($this->assistantName, ENT_QUOTES, 'UTF-8'); ?></h1>
				<span class="aia__version">v<?php echo htmlspecialchars($this->componentVersion, ENT_QUOTES, 'UTF-8'); ?></span>
			</div>
			<label class="aia__model-label" for="aia-model"><?php echo Text::_('COM_AIASSISTANT_MODEL_SELECT'); ?></label>
			<select id="aia-model" class="aia__model-select" name="model"<?php echo $this->availableModels ? '' : ' disabled'; ?>>
				<?php foreach ($this->availableModels as $availableModel) : ?>
					<option value="<?php echo htmlspecialchars($availableModel, ENT_QUOTES, 'UTF-8'); ?>"<?php echo $availableModel === $this->defaultModel ? ' selected' : ''; ?>><?php echo htmlspecialchars($availableModel, ENT_QUOTES, 'UTF-8'); ?></option>
				<?php endforeach; ?>
			</select>
			<label class="aia__model-label" for="aia-language">Taal</label>
			<select id="aia-language" class="aia__model-select" name="language">
				<option value="nl" selected>Nederlands</option>
				<option value="en">English</option>
				<option value="de">Deutsch</option>
				<option value="fr">Français</option>
			</select>
			<div class="aia__project-controls">
				<label class="aia__model-label" for="aia-project"><?php echo Text::_('COM_AIASSISTANT_PROJECT'); ?></label>
				<select id="aia-project" class="aia__model-select" aria-label="<?php echo Text::_('COM_AIASSISTANT_PROJECT'); ?>">
					<option value=""><?php echo Text::_('COM_AIASSISTANT_PROJECT_NEW_CHAT'); ?></option>
				</select>
				<button class="aia__clear" type="button" id="aia-project-new"><?php echo Text::_('COM_AIASSISTANT_PROJECT_NEW'); ?></button>
				<button class="aia__clear" type="button" id="aia-project-delete"><?php echo Text::_('COM_AIASSISTANT_PROJECT_DELETE'); ?></button>
			</div>
		</div>
		<button class="aia__clear" type="button" id="aia-clear"><?php echo Text::_('COM_AIASSISTANT_CLEAR'); ?></button>
	</header>
	<?php if ($this->modelError !== '') : ?>
		<p class="aia__notice aia__notice--error"><?php echo htmlspecialchars($this->modelError, ENT_QUOTES, 'UTF-8'); ?></p>
	<?php elseif (!$this->availableModels) : ?>
		<p class="aia__notice aia__notice--error"><?php echo Text::_('COM_AIASSISTANT_NO_MODELS'); ?></p>
	<?php endif; ?>
	<div class="aia__messages" id="aia-messages" role="log" aria-live="polite" aria-label="Gesprek"></div>
	<form class="aia__form" id="aia-form">
		<label class="visually-hidden" for="aia-prompt"><?php echo Text::_('COM_AIASSISTANT_PROMPT_LABEL'); ?></label>
		<textarea id="aia-prompt" name="prompt" rows="2" maxlength="30000" placeholder="<?php echo Text::_('COM_AIASSISTANT_PLACEHOLDER'); ?>" required></textarea>
		<button id="aia-send" type="submit"><?php echo Text::_('COM_AIASSISTANT_SEND'); ?></button>
	</form>
	<div class="aia__attachments">
		<label for="aia-files"><?php echo Text::_('COM_AIASSISTANT_ATTACH'); ?></label>
		<input id="aia-files" type="file" accept=".zip,text/*,.php,.py,.js,.ts,.json,.xml,.yml,.yaml,.md,.sql,.css,.html,.sh,.ini,.conf" multiple>
		<p><?php echo Text::_('COM_AIASSISTANT_ATTACH_HINT'); ?></p>
		<ul id="aia-file-list" aria-live="polite"></ul>
		<p id="aia-file-error" class="aia__file-error" aria-live="assertive"></p>
	</div>
	<p class="aia__hint"><?php echo Text::_('COM_AIASSISTANT_HINT'); ?></p>
	<p class="aia__disclaimer"><?php echo Text::_('COM_AIASSISTANT_AI_DISCLAIMER'); ?></p>
</section>
