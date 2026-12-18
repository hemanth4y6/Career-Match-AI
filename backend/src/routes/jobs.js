import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../auth.js";
import { matchJobs } from "../ai.js";
const r=Router();
const ROLES_SQL=`SELECT j.id,j.title,j.description,j.experience_level,j.category,
 COALESCE(json_agg(json_build_object('name',s.name,'weight',js.weight,'required',js.required) ORDER BY js.required DESC,js.weight DESC) FILTER (WHERE s.id IS NOT NULL),'[]') AS skills
 FROM jobs j LEFT JOIN job_skills js ON js.job_id=j.id LEFT JOIN skills s ON s.id=js.skill_id`;
async function computeMatches(userId){
 const [{rows:roles},{rows:skills},{rows:resumes}]=await Promise.all([
  query(`${ROLES_SQL} WHERE j.is_active=TRUE GROUP BY j.id ORDER BY j.title`),
  query("SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=$1",[userId]),
  query("SELECT raw_text FROM resumes WHERE user_id=$1 AND is_active=TRUE ORDER BY uploaded_at DESC LIMIT 1",[userId]),
 ]);
 if(!skills.length)return null;
 const results=await matchJobs({user_skills:skills.map(row=>row.name),resume_text:resumes[0]?.raw_text||"",jobs:roles});
 return results.map(match=>({...match,job:roles.find(role=>role.id===match.job_id)}));
}
r.get("/matches",requireAuth,async(req,res)=>{const matches=await computeMatches(req.user.id);if(!matches)return res.status(400).json({error:"Upload a resume first."});res.json(matches)});
r.get("/skill-gaps",requireAuth,async(req,res)=>{
 const matches=await computeMatches(req.user.id);if(!matches)return res.status(400).json({error:"Upload a resume first."});const gap={};
 for(const match of matches)for(const name of match.missing){const weight=match.job.skills.find(skill=>skill.name===name)?.weight??1;gap[name]??={skill:name,roles:0,impact:0};gap[name].roles+=1;gap[name].impact+=weight}
 const skills=Object.keys(gap);const {rows:resources}=skills.length?await query(`SELECT s.name AS skill,lr.title,lr.url,lr.resource_type,lr.is_free FROM learning_resources lr JOIN skills s ON s.id=lr.skill_id WHERE s.name=ANY($1::text[]) ORDER BY s.name,lr.title`,[skills]):{rows:[]};
 const bySkill=resources.reduce((all,item)=>{(all[item.skill]??=[]).push(item);return all},{});
 res.json(Object.values(gap).map(item=>({...item,priority:item.impact+item.roles,resources:bySkill[item.skill]||[]})).sort((a,b)=>b.priority-a.priority));
});
export default r;
