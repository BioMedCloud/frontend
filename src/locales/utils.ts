// flatten a nested object to a key-value map
export function flattenMessages(nestedMessages: Record<string, any>, prefix = '') {
  return Object.keys(nestedMessages).reduce((messages: Record<string, any>, key) => {
    let value = nestedMessages[key];
    let prefixedKey = prefix ? `${prefix}.${key}` : key;

    if (typeof value === 'string') {
      messages[prefixedKey] = value;
    } else {
      Object.assign(messages, flattenMessages(value, prefixedKey));
    }

    return messages;
  }, {});
}

// ensuring every error message is translated by ensuring every key is covered
export type CompleteErrorMessageLocales = Record<API.ErrorMessageId, string>;
