<?php
namespace Hcc\Component\Aiassistant\Administrator\Controller;

defined('_JEXEC') or die;

use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Table\Table;
use Joomla\CMS\Session\Session;
use Joomla\Registry\Registry;

class DisplayController extends BaseController
{
	public function display($cachable = false, $urlparams = [])
	{
		$this->getView('info', 'html')->display();
	}

	/**
	 * Bewaart de assistentinstellingen.
	 *
	 * @since 1.4.20
	 */
	public function save(): void
	{
		if (!Session::checkToken()) {
			throw new \RuntimeException('Ongeldig token.', 403);
		}
		$app = Factory::getApplication();
		if (!$app->getIdentity()->authorise('core.admin', 'com_aiassistant')) {
			throw new \RuntimeException('Geen toestemming.', 403);
		}
		$name = trim($app->input->post->getString('assistant_name', ''));
		$instructions = $app->input->post->get('assistant_instructions', '', 'RAW');
		$params = ComponentHelper::getParams('com_aiassistant');
		$params->set('assistant_name', mb_substr($name !== '' ? $name : 'AI Assistant', 0, 150));
		$params->set('assistant_instructions', (string) $instructions);
		$table = Table::getInstance('Extension');
		if (!$table->load(['element' => 'com_aiassistant', 'type' => 'component']) || !$table->bind(['params' => $params->toString()]) || !$table->store()) {
			throw new \RuntimeException($table->getError() ?: 'Opslaan mislukt.', 500);
		}
		$app->enqueueMessage('De assistentinstellingen zijn opgeslagen.');
		$this->setRedirect('index.php?option=com_aiassistant');
	}
}
