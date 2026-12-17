import type {ReactNode} from 'react';
export function PageHeading({kicker,title,description,aside}:{kicker:string;title:string;description:string;aside?:ReactNode}){
 return <div className="page-title"><div><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{description}</p></div>{aside}</div>;
}
