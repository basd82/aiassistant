<?php
namespace Hcc\Component\Aiassistant\Site\View\Chat;

defined('_JEXEC') or die;

use Joomla\CMS\Language\Text;
use Joomla\CMS\Factory;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Session\Session;
use Joomla\CMS\Uri\Uri;

class HtmlView extends BaseHtmlView
{
	public array $availableModels = [];
	public string $defaultModel = '';
	public string $formToken = '';
	public string $endpoint = '';
	public string $projectsEndpoint = '';
	public string $projectLoadEndpoint = '';
	public string $projectCreateEndpoint = '';
	public string $projectDeleteEndpoint = '';
	public string $modelError = '';
	public array $uploadLimits = ['maxFiles' => 3, 'maxFileSizeKb' => 100, 'maxTotalSizeKb' => 250];
	public int $userId = 0;
	public string $componentVersion = '1.4.19';

	public function display($tpl = null): void
	{
		$model = $this->getModel();
		$this->uploadLimits = $model->getUploadLimits();
		try {
			$this->availableModels = $model->getAvailableModels();
			$this->defaultModel = $model->getDefaultModel($this->availableModels);
		} catch (\Throwable $error) {
			$this->modelError = $error->getMessage();
		}
		$this->formToken = Session::getFormToken();
		$this->userId = (int) Factory::getApplication()->getIdentity()->id;
		$this->endpoint = Uri::root() . 'index.php?option=com_aiassistant&task=chat.send&format=json';
		$this->projectsEndpoint = Uri::root() . 'index.php?option=com_aiassistant&task=chat.projects&format=json';
		$this->projectLoadEndpoint = Uri::root() . 'index.php?option=com_aiassistant&task=chat.loadProject&format=json';
		$this->projectCreateEndpoint = Uri::root() . 'index.php?option=com_aiassistant&task=chat.createProject&format=json';
		$this->projectDeleteEndpoint = Uri::root() . 'index.php?option=com_aiassistant&task=chat.deleteProject&format=json';
		Factory::getApplication()->getDocument()->setTitle(Text::_('COM_AIASSISTANT_TITLE'));
		parent::display($tpl);
	}
}
