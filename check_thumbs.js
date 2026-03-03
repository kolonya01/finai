const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envContent = fs.readFileSync('d:/me/finai/.env.local', 'utf8');
const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL="(.*)"/);
const keyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY="(.*)"/);
const supabaseUrl = urlMatch[1].trim();
const supabaseKey = keyMatch[1].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    const { data, error } = await supabase
        .from('memory')
        .select('id, type, content, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

    if (error) console.error(error);
    else if (data.length === 0) console.log('No rows found.');
    else {
        data.forEach(row => {
            const hasThumb = row.content ? row.content.includes('|||') : false;
            console.log(`[ID ${row.id} - Type ${row.type}] \nLength: ${row.content?.length}. \nStarts with: ${row.content?.substring(0, 80)}...\nHas |||: ${hasThumb}\n---`);
        });
    }
}

check();
