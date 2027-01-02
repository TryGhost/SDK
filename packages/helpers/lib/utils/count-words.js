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
//
// The contents of <script> and <style> are raw text, so a `<` inside them, as in `a<b`,
// does not start a tag. The closing tag is therefore searched for in the source itself,
// instead of among the tags found by findTags. Tags inside an HTML comment are ignored.
const hiddenOpenPattern = /^<\s*(script|style)(?=[\s/>])/i;
const hiddenClosePattern = /^<\s*\/\s*(script|style)(?=[\s/>])/i;
const commentOpenPattern = /^<!--/;

// returns the position after the `>` that ends the tag starting at `start`, or -1
function findTagEnd(text, start) {
    let position = start + 1;

    while (position < text.length) {
        const character = text.charAt(position);

        if (character === '>') {
            return position + 1;
        }

        if (character === '"' || character === '\'') {
            const closingQuote = text.indexOf(character, position + 1);

            if (closingQuote === -1) {
                return -1;
            }

            position = closingQuote + 1;
        } else {
            position += 1;
        }
    }

    return -1;
}

// returns the end of the closing tag for `name` at or after `from`, or -1 when there is none
function findHiddenClose(text, from, name) {
    let start = text.indexOf('<', from);

    while (start !== -1) {
        const closing = hiddenClosePattern.exec(text.slice(start, start + name.length + 8));

        if (closing && closing[1].toLowerCase() === name) {
            const end = findTagEnd(text, start);

            // a closing tag without `>` is not a complete tag
            return end;
        }

        start = text.indexOf('<', start + 1);
    }

    return -1;
}

function dropHiddenElements(text) {
    const tags = findTags(text, '<');
    let stripped = '';
    let position = 0;
    let index = 0;
    let commentEnd = 0;
    const noLaterClose = {script: false, style: false};
    let noLaterCommentEnd = false;

    while (index < tags.length) {
        const tag = tags[index];

        // skip tags that are inside an HTML comment
        if (tag.start < commentEnd) {
            index += 1;
            continue;
        }

        const tagText = text.slice(tag.start, tag.end);

        if (!noLaterCommentEnd && commentOpenPattern.test(tagText)) {
            const end = text.indexOf('-->', tag.start + 4);

            if (end === -1) {
                noLaterCommentEnd = true;
            } else {
                commentEnd = end + 3;
                index += 1;
                continue;
            }
        }

        const opening = hiddenOpenPattern.exec(tagText);

        if (opening) {
            const name = opening[1].toLowerCase();

            if (!noLaterClose[name]) {
                const closeEnd = findHiddenClose(text, tag.end, name);

                if (closeEnd === -1) {
                    noLaterClose[name] = true;
                } else {
                    stripped += text.slice(position, tag.start) + ' ';
                    position = closeEnd;
                    index += 1;
                    while (index < tags.length && tags[index].start < closeEnd) {
                        index += 1;
                    }
                    continue;
                }
            }
        }

        index += 1;
    }

    return stripped + text.slice(position);
}
