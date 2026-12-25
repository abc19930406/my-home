// Supabase 單次查詢預設最多回傳 1000 筆，超過的部分會靜默消失；這裡分頁讀到完為止。
// 一律加上 id 作次排序：整批匯入的資料 created_at 會相同，沒有次排序時分頁邊界可能重複或漏列
const PAGE_SIZE = 1000;

export async function fetchAllRows(
  supabase: any,
  table: string,
  // tieBreak：沒有 id 欄位的資料表要指定另一個欄位，和 orderBy 合起來不可重複
  { columns = '*', orderBy = 'created_at', ascending = false, tieBreak = 'id' } = {}
): Promise<{ data: any[] | null; error: any }> {
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order(orderBy, { ascending })
      .order(tieBreak, { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return { data: null, error };
    rows.push(...data);
    if (data.length < PAGE_SIZE) return { data: rows, error: null };
  }
}
