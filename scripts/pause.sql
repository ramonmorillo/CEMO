-- Solo tras verificar destino y autorización. Conserva todos los registros.
update cemo_private.members set active=false where study='CEMO' and active;
