fx_version 'cerulean'
game 'gta5'
lua54 'yes'

this_is_a_map 'yes'

files {
    'timecycle_mods_vinewood_apt.xml',
}

client_scripts {
    '@ox_lib/init.lua',
    'client.lua'
}

data_file 'TIMECYCLEMOD_FILE' 'timecycle_mods_vinewood_apt.xml'

dependency '/assetpacks'