export function isGptModel(value) {
  return typeof value === 'string' && /^(?:[\w.-]+\/)*gpt(?:[-.][\w.-]+)?$/i.test(value);
}

function resolveModel(value, fallback) {
  const id = value?.trim();
  return isGptModel(id) ? id : fallback;
}

export function getChatModel() {
  return resolveModel(process.env.GPT_CHAT_MODEL, 'cx/gpt-5.5');
}

export function getImageModel() {
  return resolveModel(process.env.GPT_IMAGE_MODEL, 'cx/gpt-5.4-image');
}

export function getModels() {
  return { chat: getChatModel(), image: getImageModel() };
}
