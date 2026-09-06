'use strict';
const acorn=require('acorn');
const fs=require('node:fs');
function transformText(value,catalog){
    const match=/^(\s*)([\s\S]*?)(\s*)$/.exec(value),key=match[2];
    if(Object.hasOwn(catalog,key))return match[1]+catalog[key]+match[3];
    if(value.includes('<')||value.includes('>'))return value.replace(/(^|>)([^<>]+)(?=<|$)/g,(_,a,text)=>a+transformText(text,catalog)).replace(/(\b(?:title|aria-label|placeholder)=)(["'])(.*?)\2/g,(_,a,q,text)=>a+q+transformText(text,catalog).replaceAll(q,q==='"'?'&quot;':'&#39;')+q);
    return value;
}
function translateJs(source,catalog){
    const tree=acorn.parse(source,{ecmaVersion:'latest',sourceType:'script'}),edits=[];
    function visit(node,parent){if(!node||typeof node!=='object')return;
        if(node.type==='TemplateLiteral'){for(let i=0;i<node.expressions.length;i++){const e=node.expressions[i];if(e.type==='ConditionalExpression'&&e.test.type==='BinaryExpression'&&e.test.operator==='>'&&e.test.right.value===1&&['s','x'].includes(e.consequent?.value)&&e.alternate?.value===''){edits.push({start:e.test.start,end:e.test.end,text:source.slice(e.test.left.start,e.test.left.end)+' !== 1'});if(e.consequent.value==='x'&&/jeu$/.test(node.quasis[i].value.cooked))edits.push({start:e.consequent.start,end:e.consequent.end,text:JSON.stringify('s')});}}}
        if(node.type==='Literal'&&typeof node.value==='string'){
            if(parent?.type==='Property'&&parent.value===node&&!['name','title','label','description','hint','text','message','question','answer','body','placeholder','tooltip','empty','family','reason'].includes(parent.key?.name||parent.key?.value))return;
            if(parent?.type==='ArrayExpression'&&parent.elements[0]===node&&/^[a-z][a-z0-9_-]*$/.test(node.value))return;
            if(parent?.type==='Property'&&parent.key===node || parent?.type==='BinaryExpression' || parent?.type==='SwitchCase' || parent?.type==='MemberExpression')return;
            const translated=transformText(node.value,catalog);if(translated!==node.value)edits.push({start:node.start,end:node.end,text:JSON.stringify(translated)});
        }else if(node.type==='TemplateElement'){
            const translated=transformText(node.value.cooked,catalog);if(translated!==node.value.cooked)edits.push({start:node.start,end:node.end,text:translated.replaceAll('\\','\\\\').replaceAll('`','\\`').replaceAll('${','\\${')});
        }
        for(const [key,value]of Object.entries(node)){if(['start','end','value','raw'].includes(key)&&node.type==='Literal')continue;if(Array.isArray(value))value.forEach(child=>visit(child,node));else if(value&&typeof value==='object')visit(value,node);}
    }
    visit(tree);for(const edit of edits.sort((a,b)=>b.start-a.start))source=source.slice(0,edit.start)+edit.text+source.slice(edit.end);return source;
}
function translateHtml(source,catalog){return source.replace(/>[^<>]+</g,text=>'>'+transformText(text.slice(1,-1),catalog)+'<').replace(/(\b(?:title|aria-label|placeholder)=)(["'])(.*?)\2/g,(_,a,q,text)=>a+q+transformText(text,catalog).replaceAll(q,q==='"'?'&quot;':'&#39;')+q).replace('<html lang="fr">','<html lang="en">');}
module.exports={translateJs,translateHtml,transformText};
