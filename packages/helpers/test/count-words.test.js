require('./utils');

const helperUtils = require('../').utils;

describe('Word Count', function () {
    it('[success] can count words', function () {
        var html = 'Some words here',
            result = helperUtils.countWords(html);

        result.should.equal(3);
    });

    it('[success] sanitized HTML tags', function () {
        var html = '<p>This is a text example! Count me in ;)</p>',
            result = helperUtils.countWords(html);

        result.should.equal(8);
    });

    it('[success] sanitized non alpha-numeric characters', function () {
        var html = '<p>This is a text example! I love Döner. Especially number 875.</p>',
            result = helperUtils.countWords(html);

        result.should.equal(11);
    });

    it('[success] counted Chinese characters', function () {
        var html = '<p>我今天在家吃了好多好多好吃的，现在的我非常开心非常满足</p>',
            result = helperUtils.countWords(html);

        result.should.equal(26);
    });

    it('[success] sanitized white space correctly', function () {
        var html = ' <p> This is a text example!\n Count   me in ;)</p> ',
            result = helperUtils.countWords(html);

        result.should.equal(8);
    });

    it('[success] counted Arabic characters', function () {
        var html = '<p>انا هذا رائع جدا يا صاح</p>',
            result = helperUtils.countWords(html);

        result.should.equal(6);
    });

    it('[success] counted Hebrew characters', function () {
        var html = '<p>מנסה לגרום לזה לעבוד</p>',
            result = helperUtils.countWords(html);

        result.should.equal(4);
    });

    it('[success] sanitized quoted, nested and unclosed tags like the original regular expression', function () {
        // a `>` inside of a quoted attribute doesn't close the tag
        helperUtils.countWords('one <a title="two > three">four</a>').should.equal(2);
        helperUtils.countWords('one <a title=\'two > three\'>four</a>').should.equal(2);
        // a tag spans until the first `>`, even across another `<`
        helperUtils.countWords('one < two <b>three</b>').should.equal(2);
        // an unclosed quote stops the tag from being a tag
        helperUtils.countWords('one <a title="two>three</a>').should.equal(5);
        // ...but tags inside of it are still found
        helperUtils.countWords('one <a title=\'two <b>three').should.equal(5);
        // unclosed tags are kept
        helperUtils.countWords('one <two three').should.equal(3);
        // tags are replaced by a space
        helperUtils.countWords('one<br>two').should.equal(2);
        helperUtils.countWords('<p\nclass="one">two</p>').should.equal(1);
    });

    it('[success] can count words of a Handlebars.SafeString', function () {
        helperUtils.countWords({string: '<p>Some words here</p>'}).should.equal(3);
    });

    it('[success] handles a large amount of unclosed tags quickly', function () {
        // the original regular expression needed seconds for each of these
        helperUtils.countWords('<'.repeat(30000) + ' word').should.equal(1);
        helperUtils.countWords('<"'.repeat(30000) + ' word').should.equal(1);
        helperUtils.countWords('<\''.repeat(30000) + ' word').should.equal(1);
        helperUtils.countWords('<a "'.repeat(30000) + ' word').should.equal(30001);
    });

    it('[failure] throws for input that is not a string', function () {
        (function () {
            helperUtils.countWords(['Some words here']);
        }).should.throw(TypeError);

        (function () {
            helperUtils.countWords({string: 5});
        }).should.throw(TypeError);
    });

    it('[success] does not count CSS or JavaScript inside style and script elements', function () {
        helperUtils.countWords('<p>one two three</p><style>hidden css words here</style>').should.equal(3);
        helperUtils.countWords('<p>one two three</p><script>hidden js words here</script>').should.equal(3);
        helperUtils.countWords('<p>one two three</p><STYLE>.a { color: red; }</STYLE>').should.equal(3);
        helperUtils.countWords('<p>one two three</p><script type="text/javascript">var hidden = true;</script>').should.equal(3);
        helperUtils.countWords('hello<style>ignored words</style>world').should.equal(2);
    });

    it('[success] still counts visible code samples in pre and code', function () {
        helperUtils.countWords('<pre><code>const answer = 42;</code></pre>').should.equal(3);
        helperUtils.countWords('<p>before</p><pre><code>function greet() { return 1; }</code></pre><p>after</p>').should.equal(6);
    });

    it('[success] finds the closing script tag even when the script contains a less-than sign', function () {
        helperUtils.countWords('<script>if(a<b){hidden()}</script><p>visible prose between scripts</p><script>x()</script>').should.equal(4);
        helperUtils.countWords('<p>one two</p><script>for(i=0;i<n;i++){hidden words here}</script><p>three four</p>').should.equal(4);
        helperUtils.countWords('<p>one two</p><style>.a<b { color: red; }</style><p>three four</p>').should.equal(4);
    });

    it('[success] ignores a script tag that is inside an HTML comment', function () {
        helperUtils.countWords('<!-- <div> <script> --> <p>one two three</p><script>finish();</script>').should.equal(3);
        helperUtils.countWords('<!-- <style> --> <p>one two three</p><style>.hidden { color: red; }</style>').should.equal(3);
    });

    it('[success] leaves an unclosed style or script counted', function () {
        helperUtils.countWords('<p>one two</p><script>hidden words here').should.equal(5);
        helperUtils.countWords('<p>one two</p><style>hidden words here').should.equal(5);
    });
});
