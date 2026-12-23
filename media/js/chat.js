(function () {
  'use strict';

  const root = document.getElementById('aia-chat');
  if (!root) return;

  const form = document.getElementById('aia-form');
  const prompt = document.getElementById('aia-prompt');
  const messagesEl = document.getElementById('aia-messages');
  const sendButton = document.getElementById('aia-send');
  const clearButton = document.getElementById('aia-clear');
  const modelSelect = document.getElementById('aia-model');
  const languageSelect = document.getElementById('aia-language');
  const projectSelect = document.getElementById('aia-project');
  const newProjectButton = document.getElementById('aia-project-new');
  const deleteProjectButton = document.getElementById('aia-project-delete');
  const filesInput = document.getElementById('aia-files');
  const fileList = document.getElementById('aia-file-list');
  const fileError = document.getElementById('aia-file-error');
  const conversation = [];
  let activeProjectId = 0;
  const maxFiles = Number(root.dataset.maxFiles) || 3;
  const maxFileSize = (Number(root.dataset.maxFileSizeKb) || 100) * 1024;
  const maxTotalFileSize = (Number(root.dataset.maxTotalSizeKb) || 250) * 1024;
  const modelPreferenceKey = 'hcc-ai-kennis-kompas.model.' + root.dataset.userId;
  const languagePreferenceKey = 'hcc-ai-kennis-kompas.language.' + root.dataset.userId;

  if (Number(root.dataset.userId) > 0) {
    try {
      const savedModel = localStorage.getItem(modelPreferenceKey);
      if (savedModel && Array.from(modelSelect.options).some(function (option) { return option.value === savedModel; })) {
        modelSelect.value = savedModel;
      }
      const savedLanguage = localStorage.getItem(languagePreferenceKey);
      if (savedLanguage && Array.from(languageSelect.options).some(function (option) { return option.value === savedLanguage; })) {
        languageSelect.value = savedLanguage;
      }
    } catch (error) {
      // Lokale opslag kan door browserinstellingen zijn uitgeschakeld.
    }
  }

  function addMessage(role, text, pending) {
    const bubble = document.createElement('article');
    bubble.className = 'aia__message aia__message--' + role + (pending ? ' is-pending' : '');
    const label = document.createElement('span');
    label.className = 'aia__message-label';
    label.textContent = role === 'user' ? 'Jij' : 'AI';
    const body = document.createElement('div');
    body.className = 'aia__message-body';
    body.textContent = text;
    bubble.append(label, body);
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return body;
  }

  function setBusy(busy) {
    sendButton.disabled = busy || !modelSelect.value;
    prompt.disabled = busy;
    filesInput.disabled = busy;
    modelSelect.disabled = busy || !modelSelect.value;
    languageSelect.disabled = busy;
    projectSelect.disabled = busy;
    newProjectButton.disabled = busy;
    deleteProjectButton.disabled = busy || !activeProjectId;
    sendButton.textContent = busy ? 'Bezig…' : 'Verstuur';
  }

  function showFileError(message) {
    fileError.textContent = message || '';
  }

  function addReasoningSummary(body, reasoning) {
    if (typeof reasoning !== 'string' || !reasoning.trim()) return;
    const details = document.createElement('details');
    details.className = 'aia__reasoning';
    const summary = document.createElement('summary');
    summary.textContent = 'Korte toelichting';
    const content = document.createElement('div');
    content.className = 'aia__reasoning-content';
    content.innerHTML = renderMarkdown(reasoning);
    details.append(summary, content);
    body.appendChild(details);
  }

  async function postJson(endpoint, fields) {
    const body = new FormData();
    body.set(root.dataset.token, '1');
    Object.keys(fields || {}).forEach(function (key) { body.set(key, fields[key]); });
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      credentials: 'same-origin',
      body: body
    });
    const data = await response.json();
    if (!response.ok || data.error) throw new Error(data.error || 'De aanvraag is mislukt.');
    return data;
  }

  async function refreshProjects(selectedId) {
    const data = await postJson(root.dataset.projectsEndpoint, {});
    projectSelect.replaceChildren();
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.textContent = root.dataset.projectNewChat;
    projectSelect.appendChild(emptyOption);
    data.projects.forEach(function (project) {
      const option = document.createElement('option');
      option.value = String(project.id);
      option.textContent = project.title;
      projectSelect.appendChild(option);
    });
    if (selectedId) {
      projectSelect.value = String(selectedId);
      activeProjectId = Number(selectedId);
    } else {
      projectSelect.value = '';
    }
  }

  function showSavedConversation(messages) {
    conversation.length = 0;
    messagesEl.replaceChildren();
    if (!Array.isArray(messages) || !messages.length) {
      addMessage('assistant', root.dataset.greeting, false);
      return;
    }
    messages.forEach(function (message) {
      if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') return;
      conversation.push(message);
      if (message.role === 'user') {
        const attachmentNames = Array.isArray(message.attachments) && message.attachments.length
          ? '\n\nBijlagen: ' + message.attachments.map(function (item) { return item.name; }).join(', ')
          : '';
        addMessage('user', message.content + attachmentNames, false);
      } else {
        const body = addMessage('assistant', '', false);
        body.innerHTML = renderMarkdown(message.content);
        addDownloadControls(body, message.content);
        addReasoningSummary(body, message.reasoning);
      }
    });
  }

  async function selectProject(projectId) {
    if (!projectId) {
      activeProjectId = 0;
      showSavedConversation([]);
      return;
    }
    try {
      const data = await postJson(root.dataset.projectLoadEndpoint, { project_id: projectId });
      activeProjectId = Number(data.project.id);
      showSavedConversation(data.project.conversation);
    } catch (error) {
      showFileError(error.message);
    }
  }

  function updateFileList() {
    fileList.replaceChildren();
    Array.from(filesInput.files || []).forEach(function (file) {
      const item = document.createElement('li');
      item.textContent = file.name + ' (' + Math.ceil(file.size / 1024) + ' KB)';
      fileList.appendChild(item);
    });
    showFileError('');
  }

  async function makeUserContent(text, files) {
    if (files.length > maxFiles) throw new Error('Je kunt maximaal ' + maxFiles + ' bestanden tegelijk toevoegen.');
    const totalSize = files.reduce(function (sum, file) { return sum + file.size; }, 0);
    if (files.some(function (file) { return file.size > maxFileSize; }) || totalSize > maxTotalFileSize) {
      throw new Error('Een bestand is te groot. Maximaal 100 KB per bestand en 250 KB totaal.');
    }

    const attachments = [];
    for (const file of files) {
      if (/\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = '';
        const chunkSize = 0x8000;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          binary += String.fromCharCode.apply(null, bytes.subarray(offset, offset + chunkSize));
        }
        attachments.push({ name: file.name, type: 'zip', content: btoa(binary) });
        continue;
      }

      const fileText = await file.text();
      if (fileText.includes('\u0000')) {
        throw new Error('Bestand ' + file.name + ' lijkt binair. Kies tekstbestanden of een ZIP-archief met bronbestanden.');
      }
      attachments.push({ name: file.name, type: 'text', content: fileText });
    }
    return { content: text || 'Bekijk de bijgevoegde bestanden.', attachments: attachments };
  }

  function addDroppedFiles(fileCollection) {
    const dropped = Array.from(fileCollection || []);
    if (!dropped.length) return;
    const files = Array.from(filesInput.files || []).concat(dropped);
    const totalSize = files.reduce(function (sum, file) { return sum + file.size; }, 0);
    if (files.length > maxFiles) {
      showFileError('Je kunt maximaal ' + maxFiles + ' bestanden tegelijk toevoegen.');
      return;
    }
    if (files.some(function (file) { return file.size > maxFileSize; })) {
      showFileError('Een bestand is groter dan de backendlimiet van ' + Math.floor(maxFileSize / 1024) + ' KB.');
      return;
    }
    if (totalSize > maxTotalFileSize) {
      showFileError('De totale bestandsgrootte overschrijdt de backendlimiet van ' + Math.floor(maxTotalFileSize / 1024) + ' KB.');
      return;
    }

    try {
      const transfer = new DataTransfer();
      files.forEach(function (file) { transfer.items.add(file); });
      filesInput.files = transfer.files;
      updateFileList();
    } catch (error) {
      showFileError('Je browser kan deze bestanden niet aan de bijlagenlijst toevoegen.');
    }
  }

  function safeFileName(name) {
    return name.split(/[\\/]/).pop().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'ai-bestand.txt';
  }

  function downloadText(contents, filename) {
    const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeFileName(filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function languageExtension(header) {
    const language = header.trim().split(/\s+/)[0].toLowerCase();
    const extensions = {
      bash: 'sh', shell: 'sh', sh: 'sh', c: 'c', cpp: 'cpp', csharp: 'cs', css: 'css', go: 'go',
      html: 'html', java: 'java', javascript: 'js', js: 'js', json: 'json', kotlin: 'kt', markdown: 'md',
      md: 'md', perl: 'pl', pl: 'pl', php: 'php', python: 'py', py: 'py', ruby: 'rb', rust: 'rs',
      sql: 'sql', text: 'txt', txt: 'txt', typescript: 'ts', ts: 'ts', xml: 'xml', yaml: 'yml', yml: 'yml'
    };
    return extensions[language] || 'txt';
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function renderMarkdown(markdown) {
    const fence = String.fromCharCode(96).repeat(3);
    const codeBlocks = [];
    let text = escapeHtml(markdown);
    text = text.replace(new RegExp(fence + '([^\\n]*)\\n([\\s\\S]*?)' + fence, 'g'), function (_, header, code) {
      const language = header.trim().split(/\s+/)[0].replace(/[^a-zA-Z0-9_-]/g, '');
      const className = language ? ' class="language-' + language + '"' : '';
      const marker = '@@AIA_CODE_' + codeBlocks.length + '@@';
      codeBlocks.push('<pre><code' + className + '>' + code + '</code></pre>');
      return marker;
    });
    const mark = String.fromCharCode(96);
    text = text.replace(new RegExp(mark + '([^' + mark + ']+)' + mark, 'g'), '<code>$1</code>');
    const protectedHtml = [];
    text = text.replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, function (html) {
      const marker = '@@AIAHTML' + protectedHtml.length + '@@';
      protectedHtml.push(html);
      return marker;
    });
    text = text.replace(/&lt;\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)&gt;/g, '[$1]($2)');
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    text = text.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, function (html) {
      const marker = '@@AIAHTML' + protectedHtml.length + '@@';
      protectedHtml.push(html);
      return marker;
    });
    text = text.replace(/&lt;(https?:\/\/[^\n]*?)&gt;/g, '$1');
    text = text.replace(/https?:\/\/[^\s<>"']+/g, function (value) {
      const punctuation = value.match(/[.,!?;:)]+$/);
      const url = punctuation ? value.slice(0, -punctuation[0].length) : value;
      if (!url) return value;
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>' + (punctuation ? punctuation[0] : '');
    });
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');
    text = text.replace(/^(#{1,6})\s+(.+)$/gm, function (_, marks, heading) {
      const level = marks.length;
      return '<h' + level + '>' + heading + '</h' + level + '>';
    });
    text = text.replace(/(?:^|\n)((?:[-+*]\s+[^\n]+(?:\n|$))+)/g, function (block) {
      const items = block.trim().split('\n').map(function (item) {
        return '<li>' + item.replace(/^[-+*]\s+/, '') + '</li>';
      });
      return '\n<ul>' + items.join('') + '</ul>\n';
    });
    text = text.replace(/(?:^|\n)((?:\d+\.\s+[^\n]+(?:\n|$))+)/g, function (block) {
      const items = block.trim().split('\n').map(function (item) {
        return '<li>' + item.replace(/^\d+\.\s+/, '') + '</li>';
      });
      return '\n<ol>' + items.join('') + '</ol>\n';
    });
    text = text.replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>');
    text = '<p>' + text + '</p>';
    text = text.replace(/<p>\s*(<(?:h[1-6]|ul|ol|pre)\b)/g, '$1');
    text = text.replace(/<\/p>\s*<(h[1-6]|ul|ol|pre)\b/g, '<$1');
    text = text.replace(/<\/(h[1-6]|ul|ol|pre)>\s*<\/p>/g, '</$1>');
    text = text.replace(/<\/(?:ul|ol)><br><(?:ul|ol)>/g, function (separator) { return separator.replace(/<br>/g, ''); });
    text = text.replace(/<p>(@@AIA_CODE_\d+@@)<\/p>/g, '$1');
    text = text.replace(/@@AIAHTML(\d+)@@/g, function (_, number) { return protectedHtml[Number(number)] || ''; });
    return text.replace(/@@AIA_CODE_(\d+)@@/g, function (_, number) { return codeBlocks[Number(number)] || ''; });
  }

  function copyLabels() {
    const labels = {
      nl: { answer: 'Kopieer antwoord', code: 'Kopieer code', copied: 'Gekopieerd', failed: 'Kopiëren mislukt' },
      en: { answer: 'Copy answer', code: 'Copy code', copied: 'Copied', failed: 'Copy failed' },
      de: { answer: 'Antwort kopieren', code: 'Code kopieren', copied: 'Kopiert', failed: 'Kopieren fehlgeschlagen' },
      fr: { answer: 'Copier la réponse', code: 'Copier le code', copied: 'Copié', failed: 'Échec de la copie' }
    };
    return labels[languageSelect.value] || labels.nl;
  }

  async function copyToClipboard(text, html) {
    if (html && navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
      const container = document.createElement('div');
      container.innerHTML = html;
      const plain = container.innerText || container.textContent || text;
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' })
      })]);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('copy failed');
    }
  }

  function addCopyButton(container, text, html, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', async function () {
      try {
        await copyToClipboard(text, html);
        button.textContent = copyLabels().copied;
      } catch (error) {
        button.textContent = copyLabels().failed;
      }
      window.setTimeout(function () { button.textContent = label; }, 1600);
    });
    container.appendChild(button);
  }

  function addDownloadControls(container, answer) {
    const blocks = Array.from(answer.matchAll(/```([^\n`]*)\n([\s\S]*?)```/g));
    const controls = document.createElement('div');
    controls.className = 'aia__downloads';

    addCopyButton(controls, answer, renderMarkdown(answer), copyLabels().answer);

    const answerButton = document.createElement('button');
    answerButton.type = 'button';
    answerButton.textContent = root.dataset.downloadReply;
    answerButton.addEventListener('click', function () { downloadText(answer, 'ai-antwoord.txt'); });
    controls.appendChild(answerButton);

    blocks.forEach(function (match, index) {
      const header = match[1].trim();
      const namedFile = header.match(/filename\s*=\s*["']?([^"'\s]+)/i) || header.match(/\b([\w.-]+\.[a-z0-9]{1,8})\b/i);
      const filename = namedFile ? namedFile[1] : 'ai-bestand-' + (index + 1) + '.' + languageExtension(header);
      addCopyButton(controls, match[2], null, copyLabels().code);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = root.dataset.downloadFile + ': ' + safeFileName(filename);
      button.addEventListener('click', function () { downloadText(match[2], filename); });
      controls.appendChild(button);
    });

    container.appendChild(controls);
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    const text = prompt.value.trim();
    const files = Array.from(filesInput.files || []);
    if ((!text && !files.length) || sendButton.disabled) return;
    showFileError('');

    let userContent;
    try {
      userContent = await makeUserContent(text, files);
    } catch (error) {
      showFileError(error.message || root.dataset.fileError);
      return;
    }

    const displayText = (text || 'Bekijk de bijgevoegde bestanden.') + (files.length ? '\n\nBijlagen: ' + files.map(function (file) { return file.name; }).join(', ') : '');
    conversation.push({ role: 'user', content: userContent.content, attachments: userContent.attachments });
    addMessage('user', displayText, false);
    prompt.value = '';
    filesInput.value = '';
    updateFileList();
    setBusy(true);
    const responseBody = addMessage('assistant', 'Even nadenken…', true);

    try {
      const body = new FormData();
      body.set(root.dataset.token, '1');
      body.set('message', JSON.stringify(conversation[conversation.length - 1]));
      body.set('model', modelSelect.value);
      body.set('language', languageSelect.value);
      body.set('project_id', String(activeProjectId));
      const response = await fetch(root.dataset.endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: body
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'De aanvraag is mislukt.');
      responseBody.innerHTML = renderMarkdown(data.reply);
      addDownloadControls(responseBody, data.reply);
      addReasoningSummary(responseBody, data.reasoning);
      const assistantMessage = { role: 'assistant', content: data.reply };
      if (typeof data.reasoning === 'string' && data.reasoning.trim()) assistantMessage.reasoning = data.reasoning;
      conversation.push(assistantMessage);
      activeProjectId = Number(data.project_id) || 0;
      try {
        await refreshProjects(activeProjectId);
      } catch (refreshError) {
        // De chat is al opgeslagen; het projectlijstje kan later opnieuw worden geladen.
      }
    } catch (error) {
      responseBody.textContent = 'Fout: ' + (error.message || 'Er ging iets mis.');
      responseBody.parentElement.classList.add('aia__message--error');
      conversation.pop();
    } finally {
      responseBody.parentElement.classList.remove('is-pending');
      setBusy(false);
      prompt.focus();
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  });

  prompt.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  filesInput.addEventListener('change', updateFileList);

  projectSelect.addEventListener('change', async function () {
    setBusy(true);
    await selectProject(projectSelect.value);
    setBusy(false);
    prompt.focus();
  });

  newProjectButton.addEventListener('click', async function () {
    const title = window.prompt(root.dataset.projectNamePrompt);
    if (title === null) return;
    setBusy(true);
    try {
      const data = await postJson(root.dataset.projectCreateEndpoint, { title: title });
      await refreshProjects(data.project.id);
      showSavedConversation([]);
      activeProjectId = Number(data.project.id);
      showFileError('');
    } catch (error) {
      showFileError(error.message);
    } finally {
      setBusy(false);
      prompt.focus();
    }
  });

  deleteProjectButton.addEventListener('click', async function () {
    if (!activeProjectId || !window.confirm(root.dataset.projectDeleteConfirm)) return;
    setBusy(true);
    try {
      await postJson(root.dataset.projectDeleteEndpoint, { project_id: activeProjectId });
      activeProjectId = 0;
      await refreshProjects();
      showSavedConversation([]);
      showFileError('');
    } catch (error) {
      showFileError(error.message);
    } finally {
      setBusy(false);
    }
  });

  modelSelect.addEventListener('change', function () {
    if (Number(root.dataset.userId) <= 0) return;
    try {
      localStorage.setItem(modelPreferenceKey, modelSelect.value);
    } catch (error) {
      // Lokale opslag kan door browserinstellingen zijn uitgeschakeld.
    }
  });

  languageSelect.addEventListener('change', function () {
    if (Number(root.dataset.userId) <= 0) return;
    try {
      localStorage.setItem(languagePreferenceKey, languageSelect.value);
    } catch (error) {
      // Lokale opslag kan door browserinstellingen zijn uitgeschakeld.
    }
  });

  root.addEventListener('dragenter', function (event) {
    if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files')) {
      event.preventDefault();
      root.classList.add('is-dragover');
    }
  });

  root.addEventListener('dragover', function (event) {
    if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      root.classList.add('is-dragover');
    }
  });

  root.addEventListener('dragleave', function (event) {
    if (!event.relatedTarget || !root.contains(event.relatedTarget)) root.classList.remove('is-dragover');
  });

  root.addEventListener('drop', function (event) {
    if (!event.dataTransfer || !event.dataTransfer.files.length) return;
    event.preventDefault();
    root.classList.remove('is-dragover');
    addDroppedFiles(event.dataTransfer.files);
  });

  clearButton.addEventListener('click', function () {
    conversation.length = 0;
    activeProjectId = 0;
    projectSelect.value = '';
    showSavedConversation([]);
    filesInput.value = '';
    updateFileList();
    setBusy(false);
    prompt.focus();
  });

  setBusy(false);
  addMessage('assistant', root.dataset.greeting, false);
  refreshProjects().catch(function (error) { showFileError(error.message); });
})();
