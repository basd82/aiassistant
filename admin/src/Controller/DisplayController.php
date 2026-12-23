<?php
namespace Hcc\Component\Aiassistant\Administrator\Controller;

defined('_JEXEC') or die;

use Joomla\CMS\MVC\Controller\BaseController;

class DisplayController extends BaseController
{
	public function display($cachable = false, $urlparams = [])
	{
		$this->getView('info', 'html')->display();
	}
}
