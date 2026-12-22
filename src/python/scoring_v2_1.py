# scoring system in Python V2.1
import sys
from numpy import *
import pandas as pd
from itertools import *
import matplotlib.pyplot as mpl
import datetime as dt
#def AskForNumber(FirstAsk,FirstWrong,SecondWrong):
#    #FirstAsk='How many people are playing today? '
#    #FirstWrong='Is that a number, dumb dumb? how MANY? '
#    #SecondWrong='NUMBER of people! Dumb ass! how many? '
#    while True:
#        try:
#   	        number_desired = input(FirstAsk)
#            number_desired = int(number_desired)
#            while (type(number_desired)!=int and type(number_desired)!=float):
#            number_desired=input(FirstWrong)
#            else:
#                break
#        except (NameError,SyntaxError,TypeError):
#            print(SecondWrong)
#    return number_desired


def AskForNumber(FirstAsk,FirstWrong,SecondWrong):
    #FirstAsk='How many people are playing today? '
    #FirstWrong='Is that a number, dumb dumb? how MANY? '
    #SecondWrong='NUMBER of people! Dumb ass! how many? '
    while True:
        try:
            number_desired = input(FirstAsk)
            number_desired = int(number_desired)
            while (type(number_desired)!=int and type(number_desired)!=float):
                 number_desired=input(FirstWrong)
            else:
                break
        except (NameError,SyntaxError,TypeError):
            print(SecondWrong)
    return number_desired

mpl.ion()
n_people=AskForNumber('How many people are playing today?','Is that a number, dumb dumb? how MANY? ','NUMBER of people! Dumb ass! how many? ')

player_list=["" for x in range(n_people)]
for i in range(1,len(player_list)+1):
    player_list[i-1]=input('player %s is? ' % i)
print("Today's players:")
for pi in player_list:
    print(pi)

# generate a scoring dataframe
SB_base=pd.DataFrame(columns=player_list)
SB_dynamic=pd.DataFrame(zeros([1,n_people]),columns=player_list)
print("Let\'s play. good luck!")
game=0
stop_flag='False'
while stop_flag != 'end':
# start scoring
    print("===beginning set "+str(game+1)+"===")
    w_player=input('Who won this set? ')
    while w_player not in player_list:
        w_player=input(w_player+' isn\'t playing. Who really won this set? ')
    lose_list=list(player_list)
    lose_list.remove(w_player)
    for l_player in lose_list:
	    SB_dynamic.loc[0,l_player]=-AskForNumber('How much did '+l_player+' lose? ',"That's not a number! How much did "+l_player+' lose? ',"That's not a number! How much did "+l_player+' lose? ')
    
    SB_dynamic.loc[0,w_player]=-sum(SB_dynamic.loc[0,lose_list])
    SB_base=SB_base.append(SB_dynamic,ignore_index=True)
    SB_base.index=arange(1,game+2)
    print(SB_base)
    print("current score:")
    for player in SB_base.columns:
        print('*'+player+': '+str(sum(SB_base[player])))
    print("====end of set "+str(game+1)+"=====")
    stop_flag=input('enter [end] to end the game\nenter [correction] to correct the score\npress Enter to continue: ')
    if stop_flag == 'correction':
        correct_index=AskForNumber('Which set would you like to correct? ',"That's not a number! Which set would you like to correct? ","That's not a number! Which set would you like to correct? ")
        
        w_player=input('Who won set '+str(correct_index) +'? ')
        while w_player not in player_list:
            w_player=input(w_player+' isn\'t playing. Who really won this set? ')
        lose_list=list(player_list)
        lose_list.remove(w_player)
        for l_player in lose_list:
	        SB_base.loc[correct_index,l_player]=-AskForNumber('How much did '+l_player+' lose? ',"That's not a number! How much did "+l_player+' lose? ',"That's not a number! How much did "+l_player+' lose? ')
        
        SB_base.loc[correct_index,w_player]=-sum(SB_base.loc[correct_index,lose_list])
        print(SB_base)
        print("current score:")
        for player in SB_base.columns:
            print('*'+player+': '+str(sum(SB_base[player])))   
        
        stop_flag=input('enter [end] to end the game\nenter [correction] to correct the score\npress Enter to continue: ')
    game=game+1
print('============End of game===========')

output_player=['Wayne', 'Changsy', 'Ginger', 'bugbug']
if set(output_player).issuperset(SB_base.columns):
    output_name=dt.datetime.today().strftime('%Y_%m_%d')+'_score.csv'
    SB_base.to_csv(output_name,index=False)
    print('saving results to '+output_name)
    sys.stdout.flush()
total_score=SB_base.sum()
total_win=(SB_base>0).sum()
print('========winner is '+total_score.idxmax(axis=1)+'============')
wid=0.5
xloc=arange(len(total_score))+0.25

fig, ax=mpl.subplots(2, sharex=True)
barc1=ax[0].bar(xloc, total_score.values, wid, color='r')
ax[0].plot([0, len(total_score)],[0, 0], 'k-',lw=5)
ax[0].set_ylabel('Scores',fontsize=20)
ax[0].set_title('Scores by player',fontsize=20)
ax[0].set_xticks(xloc+wid/2)
ax[0].set_xticklabels(SB_base.columns)
ax[0].tick_params(axis='y',which='major',labelsize=15)
barc2=ax[1].bar(xloc, total_win.values, wid, color='b')
ax[1].set_ylabel('# of Wins',fontsize=20)
ax[1].set_title('# of win by player',fontsize=20)
ax[1].tick_params(axis='both',which='major',labelsize=20)

accum_score=SB_base.cumsum(axis=0)
fig1, ax1=mpl.subplots(figsize=(10,10))
haha=mpl.plot(accum_score,lw=2)
mpl.legend(haha,accum_score.columns.values.tolist(),loc='best',fontsize=20)
ax1.tick_params(axis='both', which='major', labelsize=20)
mpl.xlabel('Round',fontsize=20)
mpl.ylabel('Score',fontsize=20)
mpl.show()
