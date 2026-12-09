import type {NextRequest} from 'next/server';
import {handleJournal} from '../../../../rentals/journal-handler';
export async function POST(request:NextRequest,{params}:{params:Promise<{locale:string}>}){return handleJournal(request,(await params).locale);}
