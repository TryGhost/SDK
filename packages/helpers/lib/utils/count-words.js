import findTags from './find-tags';

/**
 * Word count Utility
 * @param {string} text
 * @returns {integer} word count
 * @description Takes a string and returns the number of words after sanitizing any html
 * This code is taken from https://github.com/sparksuite/simplemde-markdown-editor/blob/6abda7ab68cc20f4aca870eb243747951b90ab04/src/js/simplemde.js#L1054-L1067
 * with extra diacritics character matching.
 **/
export default function countWords(text) {
    if (!text) {
        return 0;
    }
    // protect against Handlebars.SafeString
    if (Object.prototype.hasOwnProperty.call(text, 'string')) {
        text = text.string;
    }

    text = stripTags(dropHiddenElements(text));

    const pattern = /[a-zA-ZÀ-ÿ0-9_\u0392-\u03c9\u0410-\u04F9]+|[\u4E00-\u9FFF\u3400-\u4dbf\uf900-\ufaff\u3040-\u309f\uac00-\ud7af]+/g;

    const RTLPattern = /([\u0600-\u06ff]+|[\u0591-\u05F4]+)/g;

    const match = text.match(pattern) || text.match(RTLPattern);

    let count = 0;

    if (match === null) {
        return count;
    }

    for (var i = 0; i < match.length; i += 1) {
        if (match[i].charCodeAt(0) >= 0x4e00) {
            count += match[i].length;
        } else {
            count += 1;
        }
    }

    return count;
}

// replaces every HTML tag with a space
function stripTags(text) {
    let stripped = '';
    let position = 0;

    findTags(text, '<').forEach(function (tag) {
        stripped += text.slice(position, tag.start) + ' ';
        position = tag.end;
    });

    return stripped + text.slice(position);
}

// removes <script> and <style> elements together with their contents,
// which are not visible to a reader. Visible code samples in <pre> or <code> are kept.
// An element without a closing tag is left alone, so the tags are still stripped as before.
const hiddenOpenPattern = /^<\s*(script|style)(?=[\s/>])/i;
const hiddenClosePattern = /^<\s*\/\s*(script|style)(?=[\s/>])/i;

function dropHiddenElements(text) {
    const tags = findTags(text, '<');
    let stripped = '';
    let position = 0;
    let index = 0;
    const noLaterClose = {script: false, style: false};

    while (index < tags.length) {
        const tag = tags[index];
        const opening = hiddenOpenPattern.exec(text.slice(tag.start, tag.end));

        if (opening) {
            const name = opening[1].toLowerCase();

            if (!noLaterClose[name]) {
                let closeIndex = -1;

                for (let next = index + 1; next < tags.length; next += 1) {
                    const closing = hiddenClosePattern.exec(text.slice(tags[next].start, tags[next].end));

                    if (closing && closing[1].toLowerCase() === name) {
                        closeIndex = next;
                        break;
                    }
                }

                if (closeIndex === -1) {
                    noLaterClose[name] = true;
                } else {
                    stripped += text.slice(position, tag.start) + ' ';
                    position = tags[closeIndex].end;
                    index = closeIndex + 1;
                    continue;
                }
            }
        }

        index += 1;
    }

    return stripped + text.slice(position);
}
