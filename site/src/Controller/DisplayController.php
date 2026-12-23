<?php
namespace Hcc\Component\Aiassistant\Site\Controller;

defined('_JEXEC') or die;

use Joomla\CMS\MVC\Controller\BaseController;

class DisplayController extends BaseController
{
	public function display($cachable = false, $urlparams = [])
	{
		$view = $this->getView('chat', 'html');
		$view->setModel($this->getModel('chat'), true);
		$view->display();
	}
}
