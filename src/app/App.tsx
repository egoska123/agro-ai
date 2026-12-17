import {useState} from 'react';
import {HashRouter,Navigate,Route,Routes} from 'react-router-dom';
import {AppShell} from './AppShell';
import {useAppState} from './useAppState';
import CampaignsPage from '../pages/CampaignsPage';
import TelephonyPage from '../pages/TelephonyPage';
import ResultsPage from '../pages/ResultsPage';
import CallLogPage from '../pages/CallLogPage';
export default function App(){
 const [data,setData]=useAppState(),[selected,setCampaignId]=useState('agro');
 const campaignId=data.campaigns.some(c=>c.id===selected)?selected:data.campaigns[0]?.id??'';
 const props={data,setData,campaignId,setCampaignId};
 return <HashRouter><AppShell campaigns={data.campaigns} campaignId={campaignId} onCampaignChange={setCampaignId}><Routes>
 <Route path="/" element={<Navigate to="/campaigns" replace/>}/>
 <Route path="/campaigns/*" element={<CampaignsPage {...props}/>}/>
 <Route path="/telephony" element={<TelephonyPage {...props}/>}/>
 <Route path="/results" element={<ResultsPage {...props}/>}/>
 <Route path="/calls" element={<CallLogPage {...props}/>}/>
 <Route path="*" element={<Navigate to="/campaigns" replace/>}/>
 </Routes></AppShell></HashRouter>;
}
