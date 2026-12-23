<?php
namespace Hcc\Component\Aiassistant\Administrator\View\Info;

defined('_JEXEC') or die;

use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Toolbar\ToolbarHelper;

class HtmlView extends BaseHtmlView
{
	public function display($tpl = null): void
	{
		ToolbarHelper::title(Text::_('COM_AIASSISTANT_ADMIN_TITLE'), 'comment');
		ToolbarHelper::preferences('com_aiassistant');
		parent::display($tpl);
	}
}
