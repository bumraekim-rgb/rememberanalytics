import { google } from 'googleapis';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetSpreadsheetId = searchParams.get('spreadsheetId');
    const targetSheetName = searchParams.get('sheetName');

    const masterSpreadsheetId = process.env.NEXT_PUBLIC_SPREADSHEET_ID;
    let keyString = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;

    if (!masterSpreadsheetId || !keyString) {
      return NextResponse.json(
        { error: '설정값이 누락되었습니다. (.env.local 파일을 확인해주세요)' },
        { status: 500 }
      );
    }

    keyString = keyString.trim();
    if (
      (keyString.startsWith("'") && keyString.endsWith("'")) ||
      (keyString.startsWith('"') && keyString.endsWith('"'))
    ) {
      keyString = keyString.slice(1, -1);
    }

    const credentials = JSON.parse(keyString);
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });

    // 1. 만약 파라미터가 없다면 캠페인 리스트를 반환합니다.
    if (!targetSpreadsheetId || !targetSheetName) {
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: masterSpreadsheetId,
        range: "'(tmp)campaign list'!A2:C", // 헤더 제외 A:C
      });

      const rows = response.data.values || [];
      const campaigns = rows.map((row) => ({
        name: row[0],
        spreadsheetId: row[1],
        sheetName: row[2],
      })).filter(c => c.name && c.spreadsheetId && c.sheetName);

      return NextResponse.json({ campaigns });
    }

    // 2. 파라미터가 있다면 특정 시트의 데이터를 반환합니다.
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: targetSpreadsheetId,
      range: `${targetSheetName}!A:Z`,
    });

    const rows = response.data.values;

    if (!rows || rows.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const headers = rows[0].map(h => String(h).trim());
    const data = rows.slice(1).map((row) => {
      const obj: any = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    });

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('Google Sheets API Error:', error);
    return NextResponse.json(
      { error: error.message || '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
