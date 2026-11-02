import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Verifies the Authorization: Bearer <token> header against Supabase.
 * On success, attaches req.user = { id, email }.
 * On failure, responds 401 and stops the request from going further.
 */

export async function authMiddleware(req,res,next){
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith('Bearer ')){
        return res.status(401).json({ error: 'Missing or malformed Authorization header'});
    }

    const token = authHeader.split(' ')[1];

    const {data,error} = await supabaseAdmin.auth.getUser(token);

    if(error || !data.user){
        return res.status(401).json({ error: 'Invalid or expired token '});
    }

    // Attach the verified user to the request so every route after
  // this middleware can trust req.user without re-checking anything.
  req.user = {
    id: data.user.id,
    email: data.user.email,
  };

  next();
}