<?php
namespace Hcc\Component\Aiassistant\Site\Controller;

defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Session\Session;

class ChatController extends BaseController
{
	public function send(): void
	{
		$app = Factory::getApplication();
		$input = $app->getInput();

		$this->requireSiteUser();

		$messageJson = $input->post->get('message', '', 'RAW');
		if (!is_string($messageJson) || strlen($messageJson) > 2 * 1024 * 1024) {
			$this->sendJson(['error' => 'Het bericht is groter dan de maximale aanvraaggrootte.'], 413);
		}
		$message = json_decode($messageJson, true);
		$modelName = trim($input->post->getString('model', ''));
		$language = $input->post->getCmd('language', 'nl');
		$projectId = $input->post->getInt('project_id', 0);
		if (!is_array($message) || ($message['role'] ?? '') !== 'user' || !is_string($message['content'] ?? null)) {
			$this->sendJson(['error' => 'Het bericht heeft geen geldig formaat.'], 400);
		}

		try {
			$model = $this->getModel('chat');
			$messages = [];
			if ($projectId > 0) {
				$project = $model->loadProject((int) $app->getIdentity()->id, $projectId);
				$messages = $project['conversation'];
			}
			$messages[] = $message;
			$response = $model->sendChat($messages, $modelName, $language);
			$reply = $response['reply'];
			$reasoning = $response['reasoning'];
			if ($projectId < 1) {
				$projectTitle = 'Nieuw project';
				$projectTitle = trim(preg_replace('/\s+/u', ' ', $message['content']) ?? '') ?: $projectTitle;
				$project = $model->createProject((int) $app->getIdentity()->id, $projectTitle);
				$projectId = $project['id'];
			}
			$assistantMessage = ['role' => 'assistant', 'content' => $reply];
			if ($reasoning !== '') {
				$assistantMessage['reasoning'] = $reasoning;
			}
			$messages[] = $assistantMessage;
			$model->saveProjectConversation((int) $app->getIdentity()->id, $projectId, $messages);
			$this->sendJson([
				'reply' => $reply,
				'reasoning' => $reasoning,
				'model' => $modelName,
				'project_id' => $projectId,
				'project_title' => $project['title'],
			]);
		} catch (\Throwable $error) {
			$status = (int) $error->getCode();
			if ($status < 400 || $status > 599) {
				$status = 500;
			}
			$this->sendJson(['error' => $error->getMessage()], $status);
		}
	}

	public function projects(): void
	{
		$this->requireSiteUser();
		$projects = $this->getModel('chat')->getUserProjects((int) Factory::getApplication()->getIdentity()->id);
		$this->sendJson(['projects' => $projects]);
	}

	public function loadProject(): void
	{
		$this->requireSiteUser();
		$projectId = Factory::getApplication()->getInput()->post->getInt('project_id', 0);
		try {
			$project = $this->getModel('chat')->loadProject((int) Factory::getApplication()->getIdentity()->id, $projectId);
			$this->sendJson(['project' => $project]);
		} catch (\Throwable $error) {
			$status = (int) $error->getCode();
			$this->sendJson(['error' => $error->getMessage()], $status >= 400 && $status <= 599 ? $status : 500);
		}
	}

	public function createProject(): void
	{
		$this->requireSiteUser();
		$app = Factory::getApplication();
		$title = trim($app->getInput()->post->getString('title', ''));
		try {
			$project = $this->getModel('chat')->createProject((int) $app->getIdentity()->id, $title);
			$this->sendJson(['project' => $project]);
		} catch (\Throwable $error) {
			$this->sendJson(['error' => $error->getMessage()], 500);
		}
	}

	public function deleteProject(): void
	{
		$this->requireSiteUser();
		$app = Factory::getApplication();
		$projectId = $app->getInput()->post->getInt('project_id', 0);
		try {
			$this->getModel('chat')->deleteProject((int) $app->getIdentity()->id, $projectId);
			$this->sendJson(['deleted' => true]);
		} catch (\Throwable $error) {
			$status = (int) $error->getCode();
			$this->sendJson(['error' => $error->getMessage()], $status >= 400 && $status <= 599 ? $status : 500);
		}
	}

	private function requireSiteUser(): void
	{
		$app = Factory::getApplication();
		if (!$app->getIdentity()->authorise('core.login.site')) {
			$this->sendJson(['error' => 'Je moet ingelogd zijn om de AI-assistent te gebruiken.'], 401);
		}
		if (!Session::checkToken('post')) {
			$this->sendJson(['error' => 'De beveiligingscontrole is verlopen. Vernieuw de pagina en probeer opnieuw.'], 403);
		}
	}

	private function sendJson(array $data, int $status = 200): void
	{
		$app = Factory::getApplication();
		$app->setHeader('Content-Type', 'application/json; charset=utf-8', true);
		http_response_code($status);
		echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
		$app->close();
	}
}
