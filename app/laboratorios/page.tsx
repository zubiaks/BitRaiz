import type { Metadata } from 'next';
import LabSearch from '@/components/labs/LabSearch';
export const metadata: Metadata = { title:'Laboratórios' };
export default function Page(){return <div className='container'><p className='eyebrow'>Lab Zero</p><h1>Laboratórios</h1><LabSearch /></div>}
