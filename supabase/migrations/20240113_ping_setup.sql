
-- Fonction sécurisée pour exécuter les requêtes de ping
CREATE OR REPLACE FUNCTION execute_ping_query(query_text TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    result JSONB;
    query_result JSONB;
BEGIN
    -- Exécute la requête et capture le résultat
    EXECUTE 'SELECT row_to_json(q)::jsonb FROM (' || query_text || ') q' INTO query_result;
    
    result := json_build_object(
        'executed_at', current_timestamp,
        'success', true,
        'result', COALESCE(query_result, '{}'::jsonb)
    )::jsonb;
    
    RETURN result;
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
        'error', SQLERRM,
        'executed_at', current_timestamp,
        'success', false
    )::jsonb;
END;
$$;

-- Accorde les permissions nécessaires
GRANT EXECUTE ON FUNCTION execute_ping_query TO anon, authenticated, service_role;
