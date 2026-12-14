-- Emergency stop: leave provider financial webhooks enabled.
update public.commerce_live_control set checkout_enabled=false where singleton;
