import { IMessage, IMessageWithStatus, MessageStatus } from '@/types/conversation';

export const processStreamContent = (content: string) => {
  let displayContent = '';
  let thinking = '';
  let rag = '';
  let isInThinkingMode = false;
  let isInRagMode = false;
  let buffer = '';

  for (let i = 0; i < content.length; i++) {
    if (content.slice(i, i + 5) === '<rag>') {
      isInRagMode = true;
      displayContent += buffer;
      buffer = '';
      i += 4;
      continue;
    }

    if (content.slice(i, i + 6) === '</rag>') {
      isInRagMode = false;
      i += 5;
      continue;
    }

    if (content.slice(i, i + 7) === '<think>') {
      isInThinkingMode = true;
      displayContent += buffer;
      buffer = '';
      i += 6;
      continue;
    }

    if (content.slice(i, i + 8) === '</think>') {
      isInThinkingMode = false;
      i += 7;
      continue;
    }

    if (isInRagMode) {
      rag += content[i];
    }
    else if (isInThinkingMode) {
      thinking += content[i];
    } else {
      buffer += content[i];
    }
  }

  if (!isInThinkingMode && !isInRagMode) {
    displayContent += buffer;
  }

  let status = MessageStatus.Streaming;
  if (isInThinkingMode) {
    status = MessageStatus.Thinking;
  } else if (isInRagMode) {
    status = MessageStatus.Rag;
  }

  return { thinking, rag, status, content: displayContent };
};

export const processMessages = (messages: IMessage[]): IMessageWithStatus[] => {
  return messages.map(msg => {
    const result = processStreamContent(msg.content)
    return {
      ...msg,
      thinking: result.thinking,
      rag: result.rag,
      content: result.content,
      status: result.status,
      thinkingOpen: false,
      ragOpen: false
    }
  });
}; 