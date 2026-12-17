import {useEffect,useState} from 'react';
import {seed} from '../shared/model/demoSeed';
import type {AppState} from '../shared/model/types';
const storageKey='voice-platform-demo:v1';
function initial():AppState {
 try{const local=localStorage.getItem(storageKey);return local?{...seed,...JSON.parse(local)}:seed;}catch{return seed;}
}
export function useAppState(){
 const [data,setData]=useState(initial);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(data));}catch{/* Storage may be disabled. */}},[data]);
 return [data,setData] as const;
}
